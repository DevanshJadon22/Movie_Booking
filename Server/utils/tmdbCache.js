let cachedNowPlayingIds = new Set();
let lastFetchedAt = 0;
const CACHE_TTL = 6 * 60 * 60 * 1000; // 6 hours

export async function getNowPlayingIds() {
  const now = Date.now();

  if (cachedNowPlayingIds.size > 0 && now - lastFetchedAt < CACHE_TTL) {
    return cachedNowPlayingIds;
  }

  if (!process.env.TMDB_TOKEN) {
    console.error("❌ TMDB_TOKEN is missing in Server/.env!");
    return cachedNowPlayingIds;
  }

  try {
    const headers = {
      accept: "application/json",
      Authorization: `Bearer ${process.env.TMDB_TOKEN}`,
    };

    const [page1Res, page2Res] = await Promise.all([
      fetch("https://api.themoviedb.org/3/movie/now_playing?language=en-US&page=1", { headers }),
      fetch("https://api.themoviedb.org/3/movie/now_playing?language=en-US&page=2", { headers }),
    ]);

    if (!page1Res.ok || !page2Res.ok) {
      console.error(`❌ TMDB API error: page1=${page1Res.status}, page2=${page2Res.status}`);
      return cachedNowPlayingIds;
    }

    const page1 = await page1Res.json();
    const page2 = await page2Res.json();

    const allMovies = [...(page1.results || []), ...(page2.results || [])];
    cachedNowPlayingIds = new Set(allMovies.map((m) => String(m.id)));
    lastFetchedAt = now;

    console.log(`✅ Cached ${cachedNowPlayingIds.size} TMDB now_playing movie IDs`);
    return cachedNowPlayingIds;
  } catch (err) {
    console.error("❌ Failed to refresh TMDB now_playing cache:", err.message);
    return cachedNowPlayingIds;
  }
}