import mongoose from "mongoose";

const theaterSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    city: { type: String, required: true, trim: true },
    address: { type: String, required: true },
    showTimes: {
      type: [String],
      default: ["10:30 AM", "01:45 PM", "05:15 PM", "09:00 PM"],
    },
    ticketPrice: { type: Number, required: true, default: 250 },
    isActive: { type: Boolean, default: true },

    // NEW: Supports real-life nearby theaters without duplicates
    osmId: { type: String, unique: true, sparse: true },
    source: {
      type: String,
      enum: ["admin", "nearby"],
      default: "admin",
    },
    location: {
      lat: { type: Number },
      lng: { type: Number },
    },
  },
  { timestamps: true }
);

export default mongoose.model("Theater", theaterSchema);