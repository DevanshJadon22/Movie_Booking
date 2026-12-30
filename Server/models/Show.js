import mongoose from "mongoose";

const showSchema = new mongoose.Schema(
  {
    movieId: { type: String, required: true },
    movieTitle: { type: String, required: true },
    posterPath: { type: String, default: "" },
    theater: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Theater",
      required: true,
    },
    showDate: { type: String, required: true }, // "2026-12-29"
    showTime: { type: String, required: true }, // "06:30 PM"
    ticketPrice: { type: Number, required: true },
    bookedSeats: { type: [String], default: [] },
    isSpecialShow: { type: Boolean, default: false }, // True if Admin manually added an older movie
  },
  { timestamps: true }
);

// Compound unique index: guarantees only ONE Show document per movie + theater + date + time
showSchema.index(
  { movieId: 1, theater: 1, showDate: 1, showTime: 1 },
  { unique: true }
);

export default mongoose.model("Show", showSchema);