import express from "express";
import Theater from "../models/Theater.js";
import { protect, adminOnly } from "../middleware/authMiddleware.js";

const router = express.Router();

const OSM_HEADERS = {
  "User-Agent": "QuickShowTicketBooking/1.0 (local-dev)",
  Accept: "application/json",
};

// Haversine formula: exact distance in km between two GPS points
function getDistanceKm(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return Number((R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(1));
}

// Helper 1: Query Overpass API across multiple mirrors (nodes + ways + relations)
async function fetchFromOverpass(lat, lng, radiusMeters = 25000) {
  const query = `
    [out:json][timeout:10];
    nwr["amenity"="cinema"](around:${radiusMeters},${lat},${lng});
    out center;
  `;

  const mirrors = [
    "https://overpass-api.de/api/interpreter",
    "https://overpass.kumi.systems/api/interpreter",
  ];

  for (const url of mirrors) {
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: {
          ...OSM_HEADERS,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: `data=${encodeURIComponent(query)}`,
        signal: AbortSignal.timeout(10000),
      });

      if (!res.ok) {
        console.warn(`⚠️ Overpass mirror (${url}) returned HTTP ${res.status}`);
        continue;
      }

      const data = await res.json();
      const elements = (data.elements || []).filter((el) => el.tags?.name);

      if (elements.length > 0) {
        return elements.slice(0, 15).map((el) => ({
          osmId: `${el.type}_${el.id}`,
          name: el.tags.name,
          city:
            el.tags["addr:city"] ||
            el.tags["addr:district"] ||
            el.tags["addr:suburb"] ||
            "Nearby",
          address:
            [el.tags["addr:street"], el.tags["addr:suburb"], el.tags["addr:full"]]
              .filter(Boolean)
              .join(", ") || "Cinema Complex",
          lat: el.lat ?? el.center?.lat,
          lng: el.lon ?? el.center?.lon,
        }));
      }
    } catch (err) {
      console.warn(`⚠️ Overpass mirror (${url}) failed: ${err.message}`);
    }
  }

  return [];
}

// Helper 2: Free fallback using OpenStreetMap Nominatim bounding-box search
async function fetchFromNominatim(lat, lng) {
  try {
    // ±0.22 degrees ≈ 24 km box around user's coordinates
    const delta = 0.22;
    const viewbox = `${lng - delta},${lat + delta},${lng + delta},${lat - delta}`;
    const url = `https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&q=cinema&limit=15&bounded=1&viewbox=${viewbox}`;

    const res = await fetch(url, {
      headers: OSM_HEADERS,
      signal: AbortSignal.timeout(8000),
    });

    if (!res.ok) {
      console.warn(`⚠️ Nominatim returned HTTP ${res.status}`);
      return [];
    }

    const results = await res.json();
    return (results || []).map((place) => ({
      osmId: `${place.osm_type || "nom"}_${place.osm_id || place.place_id}`,
      name: place.name || place.display_name.split(",")[0].trim(),
      city:
        place.address?.city ||
        place.address?.town ||
        place.address?.state_district ||
        "Nearby",
      address: place.display_name.split(",").slice(1, 3).join(",").trim() || "Cinema Complex",
      lat: parseFloat(place.lat),
      lng: parseFloat(place.lon),
    }));
  } catch (err) {
    console.warn(`⚠️ Nominatim fallback failed: ${err.message}`);
    return [];
  }
}

// GET /api/theaters — Public (lists all active theaters)
router.get("/", async (req, res) => {
  try {
    const theaters = await Theater.find({ isActive: true }).sort({ city: 1, name: 1 });
    res.json(theaters);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/theaters/nearby?lat=...&lng=...
router.get("/nearby", async (req, res) => {
  try {
    const lat = parseFloat(req.query.lat);
    const lng = parseFloat(req.query.lng);

    if (Number.isNaN(lat) || Number.isNaN(lng)) {
      return res.status(400).json({ message: "Valid lat and lng query params are required." });
    }

    console.log(`📍 Searching real cinemas near lat=${lat.toFixed(4)}, lng=${lng.toFixed(4)}`);

    // 1. Try Overpass mirrors first; fall back to Nominatim if Overpass is busy/empty
    let rawCinemas = await fetchFromOverpass(lat, lng, 25000);
    if (rawCinemas.length === 0) {
      console.log("🔄 Overpass returned 0/timed out — trying Nominatim fallback...");
      rawCinemas = await fetchFromNominatim(lat, lng);
    }

    console.log(`🎬 Found ${rawCinemas.length} real-life cinema(s) from OpenStreetMap`);

    const discoveredTheaters = [];
    const seenIds = new Set();

    for (const c of rawCinemas) {
      if (!c.name || !c.osmId) continue;

      const doc = await Theater.findOneAndUpdate(
        { osmId: c.osmId },
        {
          $setOnInsert: {
            osmId: c.osmId,
            name: c.name,
            city: c.city,
            address: c.address,
            showTimes: ["10:30 AM", "01:45 PM", "05:15 PM", "09:00 PM"],
            ticketPrice: 260,
            source: "nearby",
            isActive: true,
            location: { lat: c.lat, lng: c.lng },
          },
        },
        { upsert: true, new: true }
      );

      if (doc.isActive && !seenIds.has(String(doc._id))) {
        seenIds.add(String(doc._id));
        discoveredTheaters.push({
          ...doc.toObject(),
          distanceKm:
            c.lat && c.lng ? getDistanceKm(lat, lng, c.lat, c.lng) : null,
        });
      }
    }

    // 2. Include Admin theaters (source: { $ne: "nearby" } also matches older docs with no source field!)
    const adminTheaters = await Theater.find({
      isActive: true,
      source: { $ne: "nearby" },
    }).lean();

    for (const t of adminTheaters) {
      if (!seenIds.has(String(t._id))) {
        seenIds.add(String(t._id));
        discoveredTheaters.push({ ...t, distanceKm: null });
      }
    }

    // 3. Sort closest real cinemas first
    discoveredTheaters.sort((a, b) => (a.distanceKm ?? 999) - (b.distanceKm ?? 999));

    res.json(discoveredTheaters);
  } catch (err) {
    console.error("Nearby theaters error:", err.message);
    res.status(500).json({ message: err.message });
  }
});

// POST /api/theaters — Admin Only
router.post("/", protect, adminOnly, async (req, res) => {
  try {
    const { name, city, address, showTimes, ticketPrice } = req.body;
    const theater = await Theater.create({
      name,
      city,
      address,
      showTimes,
      ticketPrice,
      source: "admin",
    });
    res.status(201).json(theater);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// PATCH /api/theaters/:id/toggle — Admin Only
router.patch("/:id/toggle", protect, adminOnly, async (req, res) => {
  const theater = await Theater.findById(req.params.id);
  if (!theater) return res.status(404).json({ message: "Theater not found" });

  theater.isActive = !theater.isActive;
  await theater.save();
  res.json(theater);
});

export default router;