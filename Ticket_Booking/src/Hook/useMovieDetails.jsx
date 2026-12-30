import { useContext, useEffect, useState } from "react";
import CardContext from "../Context/CardContext";
const TOKEN = import.meta.env.VITE_TMDB_TOKEN;
const BASE_URL = 'https://api.themoviedb.org/3';

function useMovieDetails(id){
    const {selectedMovie,setSelectedMovie}=useContext(CardContext)
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    useEffect(() => {
    const needsFullDetails =!selectedMovie || String(selectedMovie.id) !== String(id) ||!selectedMovie.credits;
      if(needsFullDetails){
        const fetchMovieById=async ()=>{
            try {
                setLoading(true);
                setError(null);
                const res = await fetch(
                `https://api.themoviedb.org/3/movie/${id}?append_to_response=credits,videos`,
                {
                    method: 'GET',
                    headers: {
                        accept: 'application/json',
                        Authorization: `Bearer ${TOKEN}`,
                    },
                }
                );
                if (!res.ok) throw new Error('Failed to fetch movie details');

                const data = await res.json();
                setSelectedMovie(data); // Save into Context so the card renders
            } catch (err) {
                setError(err.message);
            }
            finally{
                setLoading(false)
            }
        };
        fetchMovieById();
      }
    }, [id,selectedMovie,setSelectedMovie])

    return {selectedMovie,loading,error}
}

export default useMovieDetails