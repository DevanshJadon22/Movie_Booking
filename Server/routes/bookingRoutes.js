// import express from "express";
// import Booking from "../models/Booking.js";
// import { protect } from "../middleware/authMiddleware.js";

// const router = express.Router();

// // POST /api/bookings (Protected)
// router.post("/", protect, async (req, res) => {
//   try {
//     const {
//       movieId,
//       movieTitle,
//       posterPath,
//       showDate,
//       showTime,
//       seats,
//       totalPrice,
//     } = req.body;

//     if (!seats || seats.length === 0) {
//       return res.status(400).json({ message: "Please select at least one seat" });
//     }

//     // Check if any requested seat is already booked for this exact show
//     const existingBookings = await Booking.find({
//       movieId,
//       showDate,
//       showTime,
//       status: "Confirmed",
//     });

//     const occupiedSeats = existingBookings.flatMap((b) => b.seats);
//     const conflictingSeats = seats.filter((seat) => occupiedSeats.includes(seat));

//     if (conflictingSeats.length > 0) {
//       return res.status(409).json({
//         message: `Seat(s) already booked: ${conflictingSeats.join(", ")}`,
//       });
//     }

//     const booking = await Booking.create({
//       user: req.userId,
//       movieId,
//       movieTitle,
//       posterPath,
//       showDate,
//       showTime,
//       seats,
//       totalPrice,
//     });

//     res.status(201).json(booking);
//   } catch (err) {
//     res.status(500).json({ message: err.message });
//   }
// });

// // GET /api/bookings/my-bookings (Protected)
// router.get("/my-bookings", protect, async (req, res) => {
//   try {
//     const bookings = await Booking.find({ user: req.userId }).sort({
//       createdAt: -1,
//     });
//     res.json(bookings);
//   } catch (err) {
//     res.status(500).json({ message: err.message });
//   }
// });

// // GET /api/bookings/occupied?movieId=1003596&showDate=2026-12-28&showTime=07:30%20PM
// router.get("/occupied", async (req, res) => {
//   try {
//     const { movieId, showDate, showTime } = req.query;

//     const bookings = await Booking.find({
//       movieId,
//       showDate,
//       showTime,
//       status: "Confirmed",
//     });

//     const occupiedSeats = bookings.flatMap((b) => b.seats);
//     res.json({ occupiedSeats });
//   } catch (err) {
//     res.status(500).json({ message: err.message });
//   }
// });

// export default router;

import express from "express";
import Booking from "../models/Booking.js";
import Show from "../models/Show.js";
import Theater from "../models/Theater.js";
import { protect } from "../middleware/authMiddleware.js";
import { getNowPlayingIds } from "../utils/tmdbCache.js";

const router = express.Router();

// POST /api/bookings (Protected)
router.post("/", protect, async (req, res) => {
  try {
    const {
      movieId,
      movieTitle,
      posterPath,
      theaterId,
      showDate,
      showTime,
      seats,
    } = req.body;

    // Basic input validation
    if (!movieId || !theaterId || !showDate || !showTime || !seats?.length) {
      return res.status(400).json({ message: "All booking fields and at least one seat are required." });
    }

    // Check if the selected theater exists and is active
    const theater = await Theater.findById(theaterId);
    if (!theater || !theater.isActive) {
      return res.status(404).json({ message: "Selected theater is unavailable." });
    }

    // Verify the movie is actually bookable (prevents API tampering for unreleased/non-theater movies)
    const nowPlayingIds = await getNowPlayingIds();
    if (!nowPlayingIds.has(String(movieId))) {
      const specialExists = await Show.exists({
        movieId: String(movieId),
        isSpecialShow: true,
      });
      if (!specialExists) {
        return res.status(400).json({
          message: "This movie is not currently playing in theaters.",
        });
      }
    }

    // STEP 1: Ensure the Show document exists (creates it on the fly if this is the 1st booking)
    await Show.updateOne(
      { movieId: String(movieId), theater: theaterId, showDate, showTime },
      {
        $setOnInsert: {
          movieTitle,
          posterPath,
          ticketPrice: theater.ticketPrice, // Always trust DB price, never frontend price
          bookedSeats: [],
        },
      },
      { upsert: true }
    );

    // STEP 2: Atomically lock the requested seats ONLY if none of them are already booked
    const lockedShow = await Show.findOneAndUpdate(
      {
        movieId: String(movieId),
        theater: theaterId,
        showDate,
        showTime,
        bookedSeats: { $nin: seats },
      },
      {
        $push: { bookedSeats: { $each: seats } },
      },
      { new: true }
    );

    if (!lockedShow) {
      return res.status(409).json({
        message: "One or more selected seats were just booked by another user.",
      });
    }

    // STEP 3: Create the user's Booking document
    const booking = await Booking.create({
      user: req.userId,
      movieId: String(movieId),
      movieTitle,
      posterPath,
      theater: theater._id,
      theaterName: `${theater.name}, ${theater.city}`,
      showDate,
      showTime,
      seats,
      totalPrice: seats.length * theater.ticketPrice,
      status: "Confirmed",
    });

    res.status(201).json(booking);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/bookings/my-bookings (Protected)
router.get("/my-bookings", protect, async (req, res) => {
  try {
    const bookings = await Booking.find({ user: req.userId }).sort({
      createdAt: -1,
    });
    res.json(bookings);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;