import nodemailer from "nodemailer";

export function parseShowDateTime(showDate, showTime) {
  // Converts "2026-12-31" + "06:30 PM" -> Date(2026, 11, 31, 18, 30, 0)
  const [timePart, modifier] = showTime.trim().split(" ");
  let [hours, minutes] = timePart.split(":").map(Number);

  if (modifier === "PM" && hours !== 12) hours += 12;
  if (modifier === "AM" && hours === 12) hours = 0;

  const [year, month, day] = showDate.split("-").map(Number);
  return new Date(year, month - 1, day, hours, minutes, 0);
}

export const sendEmail = async ({ to, bcc, subject, html }) => {
  if (!process.env.GMAIL_USER || !process.env.GMAIL_APP_PASS) {
    console.warn("⚠️ Email skipped: GMAIL_USER or GMAIL_APP_PASS missing in .env");
    return;
  }

  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.GMAIL_USER,
      pass: process.env.GMAIL_APP_PASS,
    },
  });

  const info = await transporter.sendMail({
    from: `"QuickShow Tickets" <${process.env.GMAIL_USER}>`,
    to,
    ...(bcc ? { bcc } : {}),
    subject,
    html,
  });

  console.log(`📧 Email sent to ${to} (${info.messageId})`);
};

export function buildTicketEmailHtml(userName, booking, isReminder = false) {
  const headline = isReminder
    ? "⏰ Show Reminder: Your Movie Starts Within 24 Hours!"
    : "🎟️ Booking Confirmed!";
  const intro = isReminder
    ? `Hi <strong>${userName}</strong>, don't forget your upcoming show!`
    : `Hi <strong>${userName}</strong>, your payment was successful and your seats are locked in.`;

  return `
    <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; background: #111827; color: #f9fafb; padding: 28px; border-radius: 14px;">
      <h2 style="color: #f43f5e; margin-top: 0;">${headline}</h2>
      <p style="color: #d1d5db;">${intro}</p>
      <div style="background: #1f2937; padding: 18px; border-radius: 10px; margin: 20px 0; border-left: 4px solid #f43f5e;">
        <p style="margin: 6px 0;"><strong>Movie:</strong> ${booking.movieTitle}</p>
        <p style="margin: 6px 0;"><strong>Theater:</strong> ${booking.theaterName}</p>
        <p style="margin: 6px 0;"><strong>Date &amp; Time:</strong> ${booking.showDate} at ${booking.showTime}</p>
        <p style="margin: 6px 0;"><strong>Seats:</strong> <span style="color: #fb7185; font-weight: bold;">${booking.seats.join(", ")}</span></p>
        <p style="margin: 6px 0;"><strong>Total Paid:</strong> ₹${booking.totalPrice}</p>
        <p style="margin: 6px 0; font-size: 12px; color: #9ca3af;"><strong>Booking ID:</strong> ${booking._id}</p>
      </div>
      <p style="color: #9ca3af; font-size: 13px;">Please arrive 15 minutes early and show this email at the entrance. Enjoy the show! 🍿</p>
    </div>
  `;
}