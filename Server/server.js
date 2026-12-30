import "dotenv/config";
import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import { clerkMiddleware } from "@clerk/express";

import authRoutes from "./routes/authRoutes.js";
import bookingRoutes from "./routes/bookingRoutes.js";
import theaterRoutes from "./routes/theaterRoutes.js";
import showRoutes from "./routes/showRoutes.js";
import paymentRoutes from "./routes/paymentRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import { startReminderJob } from "./utils/reminderJob.js";

const app = express();
const PORT = process.env.PORT || 8000;

// 1. Global Middlewares
// Replace your existing app.use(cors(...)) line in Server/server.js
const allowedOrigins = (process.env.CORS_ORIGIN || "http://localhost:5173")
  .split(",")
  .map((url) => url.trim().replace(/\/$/, "")); // Removes accidental trailing slashes

app.use(
  cors({
    origin: function (origin, callback) {
      // Allow server-to-server tools (Postman, cron pings) with no Origin header
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error(`CORS blocked for origin: ${origin}`));
    },
    credentials: true,
  })
);
app.use(express.json());
app.use(clerkMiddleware()); // Parses Clerk Bearer tokens on every request

// 2. Routes
app.get("/", (req, res) => {
  res.send("Ticket Booking API is running...");
});

app.use("/api/auth", authRoutes);
app.use("/api/bookings", bookingRoutes);
app.use("/api/theaters", theaterRoutes);
app.use("/api/shows", showRoutes);
app.use("/api/payment", paymentRoutes);
app.use("/api/admin", adminRoutes);

// 3. Connect DB, start cron job, then listen
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log("MongoDB Connected");
    startReminderJob();
    app.listen(PORT, () =>
      console.log(`Server running on http://localhost:${PORT}`)
    );
  })
  .catch((err) => {
    console.error("MongoDB connection error:", err.message);
    process.exit(1);
  });