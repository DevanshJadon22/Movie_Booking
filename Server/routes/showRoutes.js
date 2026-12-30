import express from "express";
import Theater from "../models/Theater.js";
import Show from "../models/Show.js";
import { getNowPlayingIds } from "../utils/tmdbCache.js"

const router = express.Router();

// 1. GET /api/shows/availability/:movieId
// Used by Movie.jsx to decide whether to show or hide "Book Ticket"
router.get("/availability/:movieId", async (req, res) => {
  try {
    const movieId = String(req.params.movieId);

    // Check 1: Is it currently in TMDB's now_playing list?
    const nowPlayingIds = await getNowPlayingIds();
    const isNowPlaying = nowPlayingIds.has(movieId);

    // Check 2: Or did Admin manually create a special show for this movie?
    const today = new Date().toISOString().split("T")[0];
    const specialShowExists = await Show.exists({
      movieId,
      isSpecialShow: true,
      showDate: { $gte: today },
    });

    // Check 3: Fetch all active theaters added by Admin
    const theaters = await Theater.find({ isActive: true }).sort({ city: 1, name: 1 });

    // Bookable ONLY if (in now_playing OR admin special show) AND at least 1 active theater exists
    const isBookable = (isNowPlaying || Boolean(specialShowExists)) && theaters.length > 0;

    res.json({
      isBookable,
      isNowPlaying,
      theaters: isBookable ? theaters : [],
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// 2. GET /api/shows/seats?movieId=...&theaterId=...&showDate=...&showTime=...
// Used by SeatBooking.jsx when a user selects a specific Theater + Date + Showtime
router.get("/seats", async (req, res) => {
  try {
    const { movieId, theaterId, showDate, showTime } = req.query;

    const show = await Show.findOne({
      movieId: String(movieId),
      theater: theaterId,
      showDate,
      showTime,
    });

    // If no Show document exists yet, 0 seats have been booked for this slot!
    res.json({
      occupiedSeats: show ? show.bookedSeats : [],
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;