import mongoose from "mongoose";

const bookingSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    movieId: { type: String, required: true },
    movieTitle: { type: String, required: true },
    posterPath: { type: String, default: "" },
    theater: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Theater",
      required: true,
    },
    theaterName: { type: String, required: true },
    showDate: { type: String, required: true }, // "2026-12-31"
    showTime: { type: String, required: true }, // "06:30 PM"

    // NEW: Parsed real Date object + reminder tracker for the 24h cron job
    showDateTime: { type: Date, required: true, index: true },
    reminderSent: { type: Boolean, default: false },

    seats: { type: [String], required: true },
    totalPrice: { type: Number, required: true },
    orderId: {
      type: String,
      unique: true, // Prevents duplicate bookings if Stripe verify is called twice
      sparse: true,
    },
    paymentId: { type: String, default: "" },
    status: {
      type: String,
      enum: ["Confirmed", "Cancelled"],
      default: "Confirmed",
    },
  },
  { timestamps: true }
);

export default mongoose.model("Booking", bookingSchema);