import React, { useContext, useEffect, useState } from "react";
import { useParams, useSearchParams, useNavigate } from "react-router-dom";
import { Clock, ArrowRight } from "lucide-react";
import { AuthContext } from "../../Context/AuthContext";
import useMovieDetails from "../../Hook/useMovieDetails";
import Loading from "../Loading/Loading";



const API_URL = import.meta.env.VITE_API_URL;
const COLS = [1, 2, 3, 4, 5, 6, 7, 8, 9];

// Matches the realistic cinema layout: top center block + 2 split-aisle sections
const TOP_ROWS = ["A", "B"];
const SPLIT_GROUPS = [
  { left: ["C", "D"], right: ["E", "F"] },
  { left: ["G", "H"], right: ["I", "J"] },
];

export default function SeatBooking() {
  const { id } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const { user, getAuthToken } = useContext(AuthContext);
  const { selectedMovie, loading } = useMovieDetails(id);

  const theaterId = searchParams.get("theaterId");
  const showDate = searchParams.get("date") || new Date().toISOString().split("T")[0];
  const initialTime = searchParams.get("time") || "";

  const [theater, setTheater] = useState(null);
  const [showTime, setShowTime] = useState(initialTime);
  const [occupiedSeats, setOccupiedSeats] = useState([]);
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [bookingError, setBookingError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // 1. Load chosen theater details (if someone visited /book/:id directly, redirect to theater picker)
  useEffect(() => {
    if (!theaterId) {
      navigate(`/select-theater/${id}`, { replace: true });
      return;
    }

    const loadTheater = async () => {
      try {
        const res = await fetch(`${API_URL}/api/theaters`);
        const all = await res.json();
        const found = all.find((t) => String(t._id) === String(theaterId));
        if (!found) {
          navigate(`/select-theater/${id}`, { replace: true });
          return;
        }
        setTheater(found);
        if (!showTime && found.showTimes?.length) {
          setShowTime(found.showTimes[0]);
        }
      } catch (err) {
        setBookingError("Failed to load theater details.");
      }
    };
    loadTheater();
  }, [theaterId, id, navigate, showTime]);

  // 2. Load occupied seats for this Movie + Theater + Date + Showtime
  useEffect(() => {
    if (!theater || !showDate || !showTime) return;

    const loadOccupied = async () => {
      try {
        const res = await fetch(
          `${API_URL}/api/shows/seats?movieId=${id}&theaterId=${theater._id}&showDate=${showDate}&showTime=${encodeURIComponent(showTime)}`
        );
        const data = await res.json();
        setOccupiedSeats(data.occupiedSeats || []);
        setSelectedSeats([]);
      } catch (err) {
        console.error("Failed to fetch occupied seats:", err);
      }
    };
    loadOccupied();
  }, [id, theater, showDate, showTime]);

  const handleTimeChange = (time) => {
    setShowTime(time);
    setSearchParams({ theaterId, date: showDate, time });
  };

  const toggleSeat = (seatId) => {
    if (occupiedSeats.includes(seatId)) return;
    setBookingError("");

    if (!selectedSeats.includes(seatId) && selectedSeats.length >= 6) {
      setBookingError("You can select up to 6 seats per booking.");
      return;
    }

    setSelectedSeats((prev) =>
      prev.includes(seatId) ? prev.filter((s) => s !== seatId) : [...prev, seatId]
    );
  };

  const handleCheckout = async () => {
  if (!theater || selectedSeats.length === 0) return;
  setBookingError("");
  setSubmitting(true);

  try {
    if (!window.Razorpay) {
      throw new Error("Razorpay SDK not loaded. Check index.html and refresh.");
    }

    // 1. Ask backend to validate seats and create a Razorpay order
    const token = await getAuthToken();
    const orderRes = await fetch(`${API_URL}/api/payment/create-order`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        movieId: String(id),
        theaterId: theater._id,
        showDate,
        showTime,
        seats: selectedSeats,
      }),
    });

    const orderData = await orderRes.json();
    if (!orderRes.ok) {
      throw new Error(orderData.message || "Could not create payment order.");
    }

    // 2. Configure and open the Razorpay Test Checkout modal
    const options = {
      key: orderData.key,
      amount: orderData.amount,
      currency: orderData.currency,
      name: "QuickShow Tickets",
      description: `${selectedMovie.title} — ${theater.name} (${selectedSeats.join(", ")})`,
      order_id: orderData.orderId,
      prefill: {
        name: user?.name || "",
        email: user?.email || "",
      },
      theme: {
        color: "#f43f5e", // Matches your rose-500 theme
      },
      // 3. Runs automatically after successful test payment in the popup
      handler: async function (response) {
        try {
          // Fetch a fresh Clerk token in case user spent > 60s in the popup
          const freshToken = await getAuthToken();

          const verifyRes = await fetch(`${API_URL}/api/payment/verify`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${freshToken}`,
            },
            body: JSON.stringify({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              movieId: String(id),
              movieTitle: selectedMovie.title,
              posterPath: selectedMovie.poster_path,
              theaterId: theater._id,
              showDate,
              showTime,
              seats: selectedSeats,
            }),
          });

          const verifyData = await verifyRes.json();
          if (!verifyRes.ok) {
            throw new Error(verifyData.message || "Payment verification failed.");
          }

          // Booking saved & email triggered -> redirect to My Bookings
          navigate("/booking", { replace: true });
        } catch (err) {
          setBookingError(err.message);
          setSubmitting(false);
        }
      },
      modal: {
        // Re-enable button if user closes the popup without paying
        ondismiss: function () {
          setSubmitting(false);
        },
      },
    };

    const rzp = new window.Razorpay(options);
    rzp.on("payment.failed", function (response) {
      setBookingError(response.error?.description || "Payment failed. Please try again.");
      setSubmitting(false);
    });
    rzp.open();
  } catch (err) {
    setBookingError(err.message);
    setSubmitting(false);
  }
};
  const renderRow = (rowLabel) => (
    <div key={rowLabel} className="flex items-center justify-center gap-2">
      {COLS.map((col) => {
        const seatId = `${rowLabel}${col}`;
        const isBooked = occupiedSeats.includes(seatId);
        const isSelected = selectedSeats.includes(seatId);

        return (
          <button
            key={seatId}
            disabled={isBooked}
            onClick={() => toggleSeat(seatId)}
            title={isBooked ? `${seatId} (Booked)` : `${seatId} — ₹${theater?.ticketPrice}`}
            className={`w-8 h-8 rounded text-[11px] font-medium border transition ${
              isBooked
                ? "bg-white/5 border-white/10 text-gray-600 cursor-not-allowed line-through"
                : isSelected
                ? "bg-rose-500 border-rose-500 text-white shadow-md shadow-rose-500/40 cursor-pointer scale-105"
                : "bg-transparent border-rose-500/45 text-gray-300 hover:bg-rose-500/20 hover:border-rose-400 cursor-pointer"
            }`}
          >
            {seatId}
          </button>
        );
      })}
    </div>
  );

  if (loading || !theater) return <Loading />;

  const totalAmount = selectedSeats.length * theater.ticketPrice;

  return (
    <div className="max-w-7xl mx-auto px-6 py-8 text-white">
      {/* Main 2-Column Cinema Layout */}
      <div className="flex flex-col lg:flex-row gap-10 items-start">
        {/* LEFT SIDEBAR: Available Timings Card */}
        <aside className="w-full lg:w-64 bg-rose-950/20 border border-rose-500/20 rounded-2xl p-6 shrink-0">
          <h2 className="text-lg font-semibold text-white mb-1">Available Timings</h2>
          <p className="text-xs text-gray-400 mb-5">
            {theater.name} • {showDate}
          </p>

          <div className="flex flex-row lg:flex-col flex-wrap gap-2.5">
            {theater.showTimes.map((time) => {
              const active = showTime === time;
              return (
                <button
                  key={time}
                  onClick={() => handleTimeChange(time)}
                  className={`flex items-center gap-2.5 px-4 py-2.5 rounded-lg text-sm font-medium transition cursor-pointer ${
                    active
                      ? "bg-rose-500 text-white shadow-md shadow-rose-500/30"
                      : "bg-white/5 text-gray-300 hover:bg-rose-500/15 hover:text-white"
                  }`}
                >
                  <Clock className="w-4 h-4" />
                  {time}
                </button>
              );
            })}
          </div>

          <button
            onClick={() => navigate(`/select-theater/${id}`)}
            className="mt-6 text-xs text-rose-400 hover:underline cursor-pointer"
          >
            ← Change theater or date
          </button>
        </aside>

        {/* RIGHT MAIN AREA: Curved Screen + Realistic Seat Map */}
        <div className="flex-1 w-full flex flex-col items-center">
          <h1 className="text-2xl font-semibold tracking-wide mb-2">
            Select your seat
          </h1>
          <p className="text-sm text-gray-400 mb-6">
            {selectedMovie?.title} • ₹{theater.ticketPrice} / ticket
          </p>

          {/* Curved Glowing Cinema Screen */}
          <div className="w-full max-w-xl flex flex-col items-center mb-10">
            <svg viewBox="0 0 600 40" className="w-full h-10 drop-shadow-[0_6px_16px_rgba(244,63,94,0.45)]">
              <path
                d="M 20 30 Q 300 0 580 30"
                fill="none"
                stroke="#f43f5e"
                strokeWidth="5"
                strokeLinecap="round"
                opacity="0.75"
              />
            </svg>
            <span className="text-[11px] tracking-[0.25em] text-gray-400 -mt-1">
              SCREEN SIDE
            </span>
          </div>

          {/* Seat Matrix (Scrollable cleanly on small screens) */}
          <div className="w-full overflow-x-auto pb-4">
            <div className="min-w-170 flex flex-col items-center gap-8">
              {/* Top Center Block (Rows A & B) */}
              <div className="flex flex-col gap-2">
                {TOP_ROWS.map((row) => renderRow(row))}
              </div>

              {/* Split-Aisle Blocks (C-D | E-F, then G-H | I-J) */}
              {SPLIT_GROUPS.map((group, idx) => (
                <div key={idx} className="flex justify-center gap-10">
                  <div className="flex flex-col gap-2">
                    {group.left.map((row) => renderRow(row))}
                  </div>
                  <div className="flex flex-col gap-2">
                    {group.right.map((row) => renderRow(row))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Legend */}
          <div className="flex gap-6 text-xs text-gray-400 mt-4">
            <span className="flex items-center gap-2">
              <span className="w-4 h-4 rounded border border-rose-500/50 inline-block" />
              Available
            </span>
            <span className="flex items-center gap-2">
              <span className="w-4 h-4 rounded bg-rose-500 inline-block" />
              Selected
            </span>
            <span className="flex items-center gap-2">
              <span className="w-4 h-4 rounded bg-white/10 border border-white/10 inline-block" />
              Booked
            </span>
          </div>

          {bookingError && (
            <p className="text-red-400 text-sm mt-4 font-medium">{bookingError}</p>
          )}

          {/* Selection Summary & Checkout Pill */}
          <div className="mt-8 flex flex-col items-center gap-3">
            {selectedSeats.length > 0 && (
              <p className="text-sm text-gray-300">
                Selected:{" "}
                <span className="text-rose-400 font-semibold">
                  {selectedSeats.join(", ")}
                </span>{" "}
                • Total:{" "}
                <span className="text-white font-bold">₹{totalAmount}</span>
              </p>
            )}

            <button
              onClick={handleCheckout}
              disabled={selectedSeats.length === 0 || submitting}
              className="flex items-center gap-2 bg-rose-500 hover:bg-rose-600 text-white px-8 py-3.5 rounded-full font-semibold shadow-lg shadow-rose-500/25 transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {submitting ? "Redirecting to Stripe..." : "Proceed to checkout"}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}