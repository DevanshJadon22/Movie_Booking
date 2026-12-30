import React, { useContext, useEffect, useState } from "react";
import { AuthContext } from "../../Context/AuthContext";
import Loading from "../Loading/Loading";

const API_URL = import.meta.env.VITE_API_URL;

export default function AdminDashboard() {
  const { getAuthToken } = useContext(AuthContext);

  const [stats, setStats] = useState(null);
  const [theaters, setTheaters] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  // Add Theater Form State
  const [name, setName] = useState("");
  const [city, setCity] = useState("");
  const [address, setAddress] = useState("");
  const [ticketPrice, setTicketPrice] = useState(250);
  const [showTimesInput, setShowTimesInput] = useState(
    "10:30 AM, 02:00 PM, 06:30 PM, 09:45 PM"
  );
  const [formMsg, setFormMsg] = useState("");

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      const token = await getAuthToken();
      const headers = { Authorization: `Bearer ${token}` };

      const [statsRes, theatersRes, bookingsRes] = await Promise.all([
        fetch(`${API_URL}/api/admin/stats`, { headers }),
        fetch(`${API_URL}/api/admin/theaters`, { headers }),
        fetch(`${API_URL}/api/admin/bookings`, { headers }),
      ]);

      setStats(await statsRes.json());
      setTheaters(await theatersRes.json());
      setBookings(await bookingsRes.json());
    } catch (err) {
      console.error("Failed loading admin dashboard:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, []);

  const handleAddTheater = async (e) => {
    e.preventDefault();
    setFormMsg("");
    try {
      const token = await getAuthToken();
      const showTimes = showTimesInput
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);

      const res = await fetch(`${API_URL}/api/theaters`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name,
          city,
          address,
          ticketPrice: Number(ticketPrice),
          showTimes,
        }),
      });

      if (!res.ok) throw new Error("Failed to add theater");

      setName("");
      setCity("");
      setAddress("");
      setFormMsg("✅ Theater added successfully!");
      loadDashboardData();
    } catch (err) {
      setFormMsg(`❌ ${err.message}`);
    }
  };

  const handleToggleTheater = async (theaterId) => {
    const token = await getAuthToken();
    await fetch(`${API_URL}/api/theaters/${theaterId}/toggle`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${token}` },
    });
    loadDashboardData();
  };

  if (loading) return <Loading />;

  return (
    <div className="max-w-6xl mx-auto px-6 py-8 text-white flex flex-col gap-10">
      <h1 className="text-3xl font-bold text-rose-500">Admin Dashboard</h1>

      {/* 1. KPI Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-zinc-900 border border-white/10 p-5 rounded-2xl">
          <p className="text-xs text-gray-400">Total Revenue</p>
          <p className="text-2xl font-bold text-green-400 mt-1">
            ₹{stats?.totalRevenue || 0}
          </p>
        </div>
        <div className="bg-zinc-900 border border-white/10 p-5 rounded-2xl">
          <p className="text-xs text-gray-400">Tickets Sold</p>
          <p className="text-2xl font-bold mt-1">{stats?.totalSeatsSold || 0}</p>
        </div>
        <div className="bg-zinc-900 border border-white/10 p-5 rounded-2xl">
          <p className="text-xs text-gray-400">Active Theaters</p>
          <p className="text-2xl font-bold text-rose-400 mt-1">
            {stats?.activeTheaters || 0} / {stats?.totalTheaters || 0}
          </p>
        </div>
        <div className="bg-zinc-900 border border-white/10 p-5 rounded-2xl">
          <p className="text-xs text-gray-400">Registered Users</p>
          <p className="text-2xl font-bold mt-1">{stats?.totalUsers || 0}</p>
        </div>
      </div>

      {/* 2. Add New Theater Form */}
      <form
        onSubmit={handleAddTheater}
        className="bg-zinc-900 border border-white/10 p-6 rounded-2xl grid grid-cols-1 md:grid-cols-2 gap-4"
      >
        <h2 className="md:col-span-2 text-xl font-semibold">Add New Theater</h2>
        <input
          type="text"
          placeholder="Theater Name (e.g., PVR Treasure Island)"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          className="bg-zinc-800 p-3 rounded-lg outline-none focus:ring-2 focus:ring-rose-500"
        />
        <input
          type="text"
          placeholder="City (e.g., Indore)"
          value={city}
          onChange={(e) => setCity(e.target.value)}
          required
          className="bg-zinc-800 p-3 rounded-lg outline-none focus:ring-2 focus:ring-rose-500"
        />
        <input
          type="text"
          placeholder="Address"
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          required
          className="bg-zinc-800 p-3 rounded-lg outline-none focus:ring-2 focus:ring-rose-500"
        />
        <input
          type="number"
          placeholder="Ticket Price (₹)"
          value={ticketPrice}
          onChange={(e) => setTicketPrice(e.target.value)}
          required
          className="bg-zinc-800 p-3 rounded-lg outline-none focus:ring-2 focus:ring-rose-500"
        />
        <input
          type="text"
          placeholder="Showtimes (comma-separated)"
          value={showTimesInput}
          onChange={(e) => setShowTimesInput(e.target.value)}
          required
          className="md:col-span-2 bg-zinc-800 p-3 rounded-lg outline-none focus:ring-2 focus:ring-rose-500"
        />
        <div className="md:col-span-2 flex items-center gap-4">
          <button
            type="submit"
            className="bg-rose-500 hover:bg-rose-600 px-6 py-2.5 rounded-xl font-semibold cursor-pointer"
          >
            Add Theater
          </button>
          {formMsg && <span className="text-sm text-gray-300">{formMsg}</span>}
        </div>
      </form>

      {/* 3. Manage Theaters */}
      <div className="bg-zinc-900 border border-white/10 p-6 rounded-2xl">
        <h2 className="text-xl font-semibold mb-4">Manage Theaters</h2>
        <div className="flex flex-col gap-3">
          {theaters.map((t) => (
            <div
              key={t._id}
              className="flex flex-wrap justify-between items-center gap-4 bg-zinc-800/60 p-4 rounded-xl"
            >
              <div>
                <p className="font-semibold">
                  {t.name}{" "}
                  <span className="text-xs text-gray-400">({t.source})</span>
                </p>
                <p className="text-xs text-gray-400">
                  {t.address}, {t.city} • ₹{t.ticketPrice}
                </p>
              </div>
              <button
                onClick={() => handleToggleTheater(t._id)}
                className={`px-4 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  t.isActive
                    ? "bg-green-500/20 text-green-400 hover:bg-green-500/30"
                    : "bg-red-500/20 text-red-400 hover:bg-red-500/30"
                }`}
              >
                {t.isActive ? "Active (Click to Pause)" : "Paused (Click to Enable)"}
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* 4. Recent Bookings Table */}
      <div className="bg-zinc-900 border border-white/10 p-6 rounded-2xl overflow-x-auto">
        <h2 className="text-xl font-semibold mb-4">Recent Customer Bookings</h2>
        <table className="w-full text-left text-sm">
          <thead className="text-gray-400 border-b border-white/10">
            <tr>
              <th className="py-2 pr-4">Customer</th>
              <th className="py-2 pr-4">Movie</th>
              <th className="py-2 pr-4">Theater &amp; Slot</th>
              <th className="py-2 pr-4">Seats</th>
              <th className="py-2">Amount</th>
            </tr>
          </thead>
          <tbody>
            {bookings.map((b) => (
              <tr key={b._id} className="border-b border-white/5">
                <td className="py-3 pr-4">
                  <p className="font-medium">{b.user?.name || "User"}</p>
                  <p className="text-xs text-gray-400">{b.user?.email}</p>
                </td>
                <td className="py-3 pr-4">{b.movieTitle}</td>
                <td className="py-3 pr-4 text-xs text-gray-300">
                  {b.theaterName}
                  <br />
                  {b.showDate} • {b.showTime}
                </td>
                <td className="py-3 pr-4 text-rose-400 font-medium">
                  {b.seats.join(", ")}
                </td>
                <td className="py-3 font-semibold">₹{b.totalPrice}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}