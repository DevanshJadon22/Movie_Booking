import React, { useContext, useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import CardContext from "../../Context/CardContext";
import Card from "../Card/Card";
import Loading from "../Loading/Loading";
import useMovieDetails from "../../Hook/useMovieDetails";

const API_URL = import.meta.env.VITE_API_URL;

function Movie() {
  const { id } = useParams();
  const { loading, error } = useMovieDetails(id);
  const { selectedMovie, handleBooking } = useContext(CardContext);

  const [isBookable, setIsBookable] = useState(false);
  const [checkingShows, setCheckingShows] = useState(true);

  useEffect(() => {
    const controller = new AbortController();

    const checkAvailability = async () => {
      try {
        setCheckingShows(true);
        setIsBookable(false);

        const res = await fetch(`${API_URL}/api/shows/availability/${id}`, {
          signal: controller.signal,
        });

        if (!res.ok) {
          setIsBookable(false);
          return;
        }

        const data = await res.json();
        setIsBookable(Boolean(data.isBookable));
      } catch (err) {
        if (err.name !== "AbortError") {
          console.error("Availability check failed:", err);
          setIsBookable(false);
        }
      } finally {
        if (!controller.signal.aborted) {
          setCheckingShows(false);
        }
      }
    };

    checkAvailability();

    return () => controller.abort();
  }, [id]);

  const handle = () => {
    handleBooking(selectedMovie.id);
  };

  if (loading) return <Loading />;
  if (error) return <p className="text-red-500 text-center mt-10">Error: {error}</p>;
  if (!selectedMovie) {
    return (
      <div className="flex justify-center items-center mt-20 py-20 text-3xl">
        No Details Found.
      </div>
    );
  }

  return (
    <>
      <h1 className="flex justify-center items-center text-4xl text-rose-500 pt-10">
        Ticket Booking
      </h1>

      <div className="flex gap-4 w-screen px-10">
        <div className="flex flex-col gap-5 justify-center items-center p-6 w-1/2">
          <Card movie={selectedMovie} />
        </div>

        <div className="flex flex-col gap-5 justify-start items-center p-6 max-w-1/2 overflow-scroll max-h-1/2">
          <div className="text-2xl font-bold">
            About: <span className="text-rose-400 px-3">{selectedMovie.title}</span>
          </div>

          <div className="text-gray-500 text-xl">
            OverView: <p className="pt-2 text-white">{selectedMovie.overview}</p>
          </div>

          <div className="flex text-gray-500 text-xl w-full pt-4">
            RunTime:
            <span className="text-white px-2">
              {selectedMovie.runtime
                ? `${Math.floor(selectedMovie.runtime / 60)} Hr ${selectedMovie.runtime % 60} Min`
                : "TBA"}
            </span>
          </div>

          <div className="text-gray-500 text-xl w-full pt-4 flex gap-4">
            Genres:
            {selectedMovie.genres?.map((g) => (
              <span className="text-lg text-white" key={g.id}>
                {g.name}
              </span>
            ))}
          </div>

          <div className="flex gap-2 text-gray-500 text-xl w-full pt-4">
            <span>Home Page:</span>
            {selectedMovie?.homepage ? (
              <a
                href={selectedMovie.homepage}
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-300 hover:underline break-all"
              >
                {selectedMovie.homepage}
              </a>
            ) : (
              <span className="text-gray-400">Not Available</span>
            )}
          </div>

          <div className="flex flex-col items-center justify-center gap-6 pt-4">
            <h2 className="text-2xl flex w-full text-gray-500">Cast Members</h2>
            <div className="flex gap-4 w-full pt-4">
              {selectedMovie.credits?.cast?.slice(0, 6).map((cast) => (
                <div key={cast.id} className="flex flex-col gap-2">
                  <img
                    src={`https://image.tmdb.org/t/p/w185${cast.profile_path}`}
                    alt={cast.name}
                  />
                  {cast.name}
                </div>
              ))}
            </div>
          </div>

          <div className="font-semibold text-xl">
            Rating: {selectedMovie.vote_average?.toFixed(1)}/10 ⭐️{" "}
            <span className="text-gray-500">({selectedMovie.vote_count})</span>
          </div>

          {/* Button ONLY appears when the movie is actively playing in theaters */}
          {!checkingShows && isBookable && (
            <button
              className="bg-rose-500 p-4 mt-5 rounded-2xl hover:bg-rose-700 hover:shadow-lg transition duration-300 ease-in-out cursor-pointer"
              onClick={handle}
            >
              Book Ticket
            </button>
          )}
        </div>
      </div>
    </>
  );
}

export default Movie;