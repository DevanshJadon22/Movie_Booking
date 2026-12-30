import React, { useContext, useEffect, useState } from "react";
import { AuthContext } from "../../Context/AuthContext";
import Loading from "../Loading/Loading";

const API_URL = import.meta.env.VITE_API_URL;

export default function Booking() {
  const { getAuthToken, user, isLoaded, isSignedIn } = useContext(AuthContext);

  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    // Wait until Clerk has finished loading the active session
    if (!isLoaded || !isSignedIn) return;

    let cancelled = false;

    const fetchMyBookings = async () => {
      try {
        setLoading(true);
        setError("");

        // Fetch a fresh Clerk JWT right before calling Express
        const token = await getAuthToken();
        if (!token) {
          throw new Error("Session token not ready yet. Please refresh.");
        }

        const res = await fetch(`${API_URL}/api/bookings/my-bookings`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.message || "Failed to load bookings");
        }

        if (!cancelled) {
          setBookings(Array.isArray(data) ? data : []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchMyBookings();

    return () => {
      cancelled = true;
    };
  }, [isLoaded, isSignedIn, getAuthToken]);

  if (!isLoaded || loading) return <Loading />;

  return (
    <div className="max-w-4xl mx-auto p-8 text-white min-h-[65vh]">
      <h1 className="text-3xl font-bold text-rose-500 mb-6">
        {user?.name || "My"}&apos;s Bookings
      </h1>

      {error && (
        <div className="bg-red-500/10 border border-red-500/40 text-red-300 p-4 rounded-xl mb-6">
          {error}
        </div>
      )}

      {bookings.length === 0 && !error ? (
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-10 text-center text-gray-400">
          You haven&apos;t booked any tickets yet.
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {bookings.map((b) => (
            <div
              key={b._id}
              className="flex flex-wrap sm:flex-nowrap gap-5 bg-gray-900 p-4 rounded-xl border border-gray-800 items-center"
            >
              {b.posterPath && (
                <img
                  src={`https://image.tmdb.org/t/p/w200${b.posterPath}`}
                  alt={b.movieTitle}
                  className="w-20 h-28 object-cover rounded-lg"
                />
              )}

              <div className="flex-1">
                <h2 className="text-xl font-bold">{b.movieTitle}</h2>
                <p className="text-rose-400 text-sm font-medium mt-0.5">
                  {b.theaterName}
                </p>
                <p className="text-gray-400 text-sm mt-1">
                  {b.showDate} • {b.showTime}
                </p>
                <p className="text-sm mt-1">
                  Seats:{" "}
                  <span className="text-white font-semibold">
                    {b.seats.join(", ")}
                  </span>
                </p>
              </div>

              <div className="text-right">
                <p className="text-lg font-bold">₹{b.totalPrice}</p>
                <span className="inline-block mt-1 text-xs bg-green-600/20 text-green-400 px-2.5 py-1 rounded-full">
                  {b.status}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}