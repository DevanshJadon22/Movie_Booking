import { useEffect, useState } from 'react';

const BASE_URL = 'https://api.themoviedb.org/3';
const TOKEN = import.meta.env.VITE_TMDB_TOKEN;

function useMovie(endpoint = 'now_playing') {
  const [movies, setMovies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const controller = new AbortController();

    const fetchMovies = async () => {
      try {
        setLoading(true);
        setError(null);

        const res = await fetch(
          `${BASE_URL}/movie/${endpoint}?language=en-US&page=1&region=IN`,
          {
            method: 'GET',
            headers: {
              accept: 'application/json',
              Authorization: `Bearer ${TOKEN}`,
            },
            signal: controller.signal,
          }
        );

        if (!res.ok) {
          throw new Error(`Failed to fetch movies: ${res.status}`);
        }

        const data = await res.json();
        setMovies(data.results || []);
      } catch (err) {
        if (err.name !== 'AbortError') {
          setError(err.message);
          console.error(err);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchMovies();

    return () => controller.abort();
  }, [endpoint]);

  return { movies, loading, error };
}

export default useMovie;