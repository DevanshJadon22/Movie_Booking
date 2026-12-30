import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { MapPin, Clock, Navigation } from "lucide-react";
import useMovieDetails from "../../Hook/useMovieDetails";
import Loading from "../Loading/Loading";

const API_URL = import.meta.env.VITE_API_URL;

// Helper: Generate next 7 days for the date selector strip
function getNext7Days() {
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + i);
    return {
      iso: d.toISOString().split("T")[0],
      day: d.toLocaleDateString("en-US", { weekday: "short" }),
      num: d.getDate(),
      month: d.toLocaleDateString("en-US", { month: "short" }),
    };
  });
}

export default function SelectTheater() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { selectedMovie, loading } = useMovieDetails(id);

  const dates = getNext7Days();
  const [selectedDate, setSelectedDate] = useState(dates[0].iso);
  const [theaters, setTheaters] = useState([]);
  const [fetching, setFetching] = useState(true);
  const [locating, setLocating] = useState(false);
  const [locationMsg, setLocationMsg] = useState("");
  const [isBookable, setIsBookable] = useState(true);

  // Load default active theaters from MongoDB
  useEffect(() => {
    const loadDefaultTheaters = async () => {
      try {
        setFetching(true);
        const res = await fetch(`${API_URL}/api/shows/availability/${id}`);
        const data = await res.json();
        setIsBookable(Boolean(data.isBookable));
        setTheaters(data.theaters || []);
      } catch (err) {
        console.error("Failed to fetch theaters:", err);
      } finally {
        setFetching(false);
      }
    };
    loadDefaultTheaters();
  }, [id]);

  // Fetch real-life cinemas near user's current GPS coordinates
  const handleFindNearby = () => {
    if (!navigator.geolocation) {
      setLocationMsg("Geolocation is not supported by your browser.");
      return;
    }

    setLocating(true);
    setLocationMsg("Detecting your location and searching nearby cinemas...");

    navigator.geolocation.getCurrentPosition(
  async (pos) => {
    try {
      const { latitude, longitude } = pos.coords;
      const res = await fetch(
        `${API_URL}/api/theaters/nearby?lat=${latitude}&lng=${longitude}`
      );
      const data = await res.json();

      if (Array.isArray(data) && data.length > 0) {
        const nearbyCount = data.filter((t) => t.source === "nearby").length;
        setTheaters(data);
        setLocationMsg(
          nearbyCount > 0
            ? `Found ${nearbyCount} real cinema(s) near you + ${data.length - nearbyCount} partner theater(s)`
            : `Showing ${data.length} available theater(s)`
        );
      } else {
        setLocationMsg("No cinemas found near your location right now.");
      }
    } catch (err) {
      setLocationMsg("Could not load nearby cinemas. Showing default theaters.");
    } finally {
      setLocating(false);
    }
  },
  (geoErr) => {
    setLocating(false);
    setLocationMsg(`Location error: ${geoErr.message}. Showing default theaters.`);
  },
  { enableHighAccuracy: true, timeout: 10000, maximumAge: 300000 }
);
  };

  const handleSelectShowtime = (theaterId, time) => {
    navigate(
      `/book/${id}?theaterId=${theaterId}&date=${selectedDate}&time=${encodeURIComponent(time)}`
    );
  };

  if (loading || fetching) return <Loading />;
  if (!isBookable) {
    return (
      <div className="text-center text-gray-300 mt-20 text-xl">
        This movie is currently not playing in theaters.
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-6 py-8 text-white">
      {/* Movie Title & Location Trigger */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-6">
        <div>
          <p className="text-sm text-rose-400 uppercase tracking-wider font-medium">
            Select Theater &amp; Showtime
          </p>
          <h1 className="text-3xl font-bold mt-1">{selectedMovie?.title}</h1>
        </div>

        <button
          onClick={handleFindNearby}
          disabled={locating}
          className="flex items-center gap-2 bg-rose-500/15 hover:bg-rose-500/25 text-rose-400 border border-rose-500/40 px-4 py-2.5 rounded-xl text-sm font-medium transition cursor-pointer disabled:opacity-50"
        >
          <Navigation className="w-4 h-4" />
          {locating ? "Locating..." : "Use My Current Location"}
        </button>
      </div>

      {locationMsg && (
        <p className="text-xs text-rose-300/90 mt-3">{locationMsg}</p>
      )}

      {/* 7-Day Date Strip */}
      <div className="flex gap-3 overflow-x-auto py-6">
        {dates.map((d) => {
          const active = selectedDate === d.iso;
          return (
            <button
              key={d.iso}
              onClick={() => setSelectedDate(d.iso)}
              className={`min-w-18.5 flex flex-col items-center py-3 px-4 rounded-xl border transition cursor-pointer ${
                active
                  ? "bg-rose-500 border-rose-500 text-white shadow-lg shadow-rose-500/25"
                  : "bg-white/5 border-white/10 text-gray-300 hover:border-rose-500/50"
              }`}
            >
              <span className="text-xs uppercase">{d.day}</span>
              <span className="text-xl font-bold">{d.num}</span>
              <span className="text-xs opacity-80">{d.month}</span>
            </button>
          );
        })}
      </div>

      {/* Theater Cards */}
      <div className="flex flex-col gap-4 mt-2">
        {theaters.map((theater) => (
          <div
            key={theater._id}
            className="bg-zinc-900/80 border border-white/10 rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-6 hover:border-rose-500/40 transition"
          >
            <div>
              <div className="flex items-center gap-3">
                <h2 className="text-xl font-semibold text-white">{theater.name}</h2>
                {theater.distanceKm != null && (
                  <span className="text-xs bg-rose-500/15 text-rose-300 px-2.5 py-0.5 rounded-full">
                    {theater.distanceKm} km away
                  </span>
                )}
              </div>
              <p className="text-sm text-gray-400 flex items-center gap-1.5 mt-1">
                <MapPin className="w-4 h-4 text-rose-500" />
                {theater.address}, {theater.city}
              </p>
              <p className="text-sm text-rose-400 font-semibold mt-2">
                ₹{theater.ticketPrice} per seat
              </p>
            </div>

            {/* Showtime Buttons */}
            <div className="flex flex-wrap gap-2.5">
              {(theater.showTimes || []).map((time) => (
                <button
                  key={time}
                  onClick={() => handleSelectShowtime(theater._id, time)}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-lg border border-rose-500/40 bg-rose-500/5 hover:bg-rose-500 text-rose-200 hover:text-white text-sm font-medium transition cursor-pointer"
                >
                  <Clock className="w-3.5 h-3.5" />
                  {time}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}