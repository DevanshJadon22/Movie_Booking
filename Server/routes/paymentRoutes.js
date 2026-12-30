import express from "express";
import Razorpay from "razorpay";
import crypto from "crypto";
import Theater from "../models/Theater.js";
import Show from "../models/Show.js";
import Booking from "../models/Booking.js";
import { protect } from "../middleware/authMiddleware.js";
import { getNowPlayingIds } from "../utils/tmdbCache.js";
import {
  sendEmail,
  buildTicketEmailHtml,
  parseShowDateTime,
} from "../utils/sendEmail.js";

const router = express.Router();

// Initialize Razorpay lazily so process.env is guaranteed to be populated
function getRazorpay() {
  if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
    throw new Error("RAZORPAY_KEY_ID or RAZORPAY_KEY_SECRET is missing in Server/.env");
  }
  return new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
  });
}

// =========================================================================
// ROUTE 1: POST /api/payment/create-order (Protected by Clerk)
// Validates theater, movie & seats BEFORE opening the payment popup
// =========================================================================
router.post("/create-order", protect, async (req, res) => {
  try {
    const { movieId, theaterId, showDate, showTime, seats } = req.body;

    if (!movieId || !theaterId || !showDate || !showTime || !seats?.length) {
      return res
        .status(400)
        .json({ message: "All booking fields and at least one seat are required." });
    }

    // 1. Validate theater exists and is active
    const theater = await Theater.findById(theaterId);
    if (!theater || !theater.isActive) {
      return res.status(404).json({ message: "Selected theater is unavailable." });
    }

    // 2. Verify movie is currently playing in theaters (or admin special show)
    const nowPlayingIds = await getNowPlayingIds();
    if (!nowPlayingIds.has(String(movieId))) {
      const specialExists = await Show.exists({
        movieId: String(movieId),
        isSpecialShow: true,
      });
      if (!specialExists) {
        return res
          .status(400)
          .json({ message: "This movie is not currently playing in theaters." });
      }
    }

    // 3. Pre-check if any requested seat is already taken
    const existingShow = await Show.findOne({
      movieId: String(movieId),
      theater: theaterId,
      showDate,
      showTime,
    });

    if (existingShow) {
      const taken = seats.filter((s) => existingShow.bookedSeats.includes(s));
      if (taken.length > 0) {
        return res.status(409).json({
          message: `Seat(s) already booked: ${taken.join(", ")}`,
        });
      }
    }

    // 4. Calculate total on the backend (Razorpay expects amount in paise: ₹250 = 25000)
    const totalRupees = seats.length * theater.ticketPrice;
    const razorpay = getRazorpay();

    const order = await razorpay.orders.create({
      amount: totalRupees * 100,
      currency: "INR",
      receipt: `rcpt_${Date.now()}`,
    });

    res.json({
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      key: process.env.RAZORPAY_KEY_ID, // Public Test Key ID (safe to send to React)
    });
  } catch (err) {
    console.error("Razorpay create-order error:", err.message);
    res.status(500).json({ message: err.message });
  }
});

// =========================================================================
// ROUTE 2: POST /api/payment/verify (Protected by Clerk)
// Verifies HMAC-SHA256 signature -> Atomic seat lock -> Save booking -> Email
// =========================================================================
router.post("/verify", protect, async (req, res) => {
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      movieId,
      movieTitle,
      posterPath,
      theaterId,
      showDate,
      showTime,
      seats,
    } = req.body;

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({ message: "Missing Razorpay payment details." });
    }

    // 1. Idempotency check: prevent duplicate bookings for the same order
    const existingBooking = await Booking.findOne({ orderId: razorpay_order_id });
    if (existingBooking) {
      return res.json({
        message: "Booking already confirmed.",
        booking: existingBooking,
      });
    }

    // 2. Cryptographic HMAC-SHA256 signature verification (tamper-proof)
    const body = `${razorpay_order_id}|${razorpay_payment_id}`;
    const expectedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(body)
      .digest("hex");

    if (expectedSignature !== razorpay_signature) {
      return res
        .status(400)
        .json({ message: "Payment verification failed! Invalid signature." });
    }

    // 3. Fetch authoritative theater details from MongoDB
    const theater = await Theater.findById(theaterId);
    if (!theater || !theater.isActive) {
      return res.status(404).json({ message: "Selected theater is unavailable." });
    }

    // 4. STEP 1: Upsert Show document on-demand
    await Show.updateOne(
      { movieId: String(movieId), theater: theaterId, showDate, showTime },
      {
        $setOnInsert: {
          movieTitle,
          posterPath: posterPath || "",
          ticketPrice: theater.ticketPrice,
          bookedSeats: [],
        },
      },
      { upsert: true }
    );

    // 5. STEP 2: Atomically lock seats ONLY if none were booked mid-checkout
    const lockedShow = await Show.findOneAndUpdate(
      {
        movieId: String(movieId),
        theater: theaterId,
        showDate,
        showTime,
        bookedSeats: { $nin: seats },
      },
      { $push: { bookedSeats: { $each: seats } } },
      { new: true }
    );

    if (!lockedShow) {
      return res.status(409).json({
        message:
          "One or more seats were booked by another user during payment. Refund will be initiated.",
      });
    }

    // 6. Calculate showDateTime for the 24-hour reminder cron job
    const showDateTime = parseShowDateTime(showDate, showTime);
    const hoursUntilShow = (showDateTime.getTime() - Date.now()) / (1000 * 60 * 60);

    // 7. STEP 3: Save Booking document
    const booking = await Booking.create({
      user: req.userId,
      movieId: String(movieId),
      movieTitle,
      posterPath: posterPath || "",
      theater: theater._id,
      theaterName: `${theater.name}, ${theater.city}`,
      showDate,
      showTime,
      showDateTime,
      // Skip separate 24h reminder if the show starts within 24 hours of booking
      reminderSent: hoursUntilShow <= 24,
      seats,
      totalPrice: seats.length * theater.ticketPrice,
      orderId: razorpay_order_id,
      paymentId: razorpay_payment_id,
      status: "Confirmed",
    });

    // 8. Send instant confirmation email in the background (non-blocking)
    if (req.user?.email) {
      sendEmail({
        to: req.user.email,
        bcc:
          req.user.email !== process.env.GMAIL_USER
            ? process.env.GMAIL_USER
            : undefined,
        subject: `🎟️ Ticket Confirmed: ${booking.movieTitle} (${booking.seats.join(", ")})`,
        html: buildTicketEmailHtml(req.user.name, booking, false),
      }).catch((err) => console.error("❌ Confirmation email failed:", err.message));
    }

    res.status(201).json({
      message: "Payment verified and booking confirmed!",
      booking,
    });
  } catch (err) {
    console.error("Razorpay verify error:", err.message);
    res.status(500).json({ message: err.message });
  }
});

export default router;