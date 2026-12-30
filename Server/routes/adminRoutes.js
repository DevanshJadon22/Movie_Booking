import express from "express";
import Booking from "../models/Booking.js";
import Theater from "../models/Theater.js";
import User from "../models/User.js";
import { protect, adminOnly } from "../middleware/authMiddleware.js";

const router = express.Router();

// All routes in this file require BOTH valid Clerk login AND admin role
router.use(protect, adminOnly);

// GET /api/admin/stats — KPI cards for Admin Dashboard
router.get("/stats", async (req, res) => {
  try {
    const [sales] = await Booking.aggregate([
      { $match: { status: "Confirmed" } },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: "$totalPrice" },
          totalBookings: { $sum: 1 },
          totalSeatsSold: { $sum: { $size: "$seats" } },
        },
      },
    ]);

    const [totalUsers, activeTheaters, totalTheaters] = await Promise.all([
      User.countDocuments(),
      Theater.countDocuments({ isActive: true }),
      Theater.countDocuments(),
    ]);

    res.json({
      totalRevenue: sales?.totalRevenue || 0,
      totalBookings: sales?.totalBookings || 0,
      totalSeatsSold: sales?.totalSeatsSold || 0,
      totalUsers,
      activeTheaters,
      totalTheaters,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/admin/bookings — All customer bookings (latest first)
router.get("/bookings", async (req, res) => {
  try {
    const bookings = await Booking.find()
      .populate("user", "name email")
      .sort({ createdAt: -1 })
      .limit(50);
    res.json(bookings);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/admin/theaters — Lists ALL theaters (including paused ones)
router.get("/theaters", async (req, res) => {
  try {
    const theaters = await Theater.find().sort({ createdAt: -1 });
    res.json(theaters);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;