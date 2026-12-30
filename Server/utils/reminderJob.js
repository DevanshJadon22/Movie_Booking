import cron from "node-cron";
import Booking from "../models/Booking.js";
import { sendEmail, buildTicketEmailHtml } from "./sendEmail.js";

export function startReminderJob() {
  // Runs every 15 minutes
  cron.schedule("*/15 * * * *", async () => {
    try {
      const now = new Date();
      const in24Hours = new Date(now.getTime() + 24 * 60 * 60 * 1000);

      const upcomingBookings = await Booking.find({
        status: "Confirmed",
        reminderSent: false,
        showDateTime: { $gt: now, $lte: in24Hours },
      }).populate("user", "name email");

      if (upcomingBookings.length === 0) return;

      console.log(`⏰ Sending 24h show reminders for ${upcomingBookings.length} booking(s)...`);

      for (const booking of upcomingBookings) {
        if (!booking.user?.email) continue;

        try {
          await sendEmail({
            to: booking.user.email,
            subject: `⏰ Reminder: ${booking.movieTitle} at ${booking.showTime} (${booking.showDate})`,
            html: buildTicketEmailHtml(booking.user.name, booking, true),
          });

          // Mark as sent ONLY after email succeeds
          booking.reminderSent = true;
          await booking.save();
        } catch (emailErr) {
          console.error(`Failed reminder for booking ${booking._id}:`, emailErr.message);
        }
      }
    } catch (err) {
      console.error("❌ Reminder cron job failed:", err.message);
    }
  });

  console.log("✅ 24-hour show reminder cron job started (runs every 15 min)");
}