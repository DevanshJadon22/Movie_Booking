import {  createContext, useState } from "react";
import { useNavigate } from "react-router-dom";
import useMovieDetails from "../Hook/useMovieDetails";

const CardContext=createContext({
    selectedMovie:null,
    setSelectedMovie:()=>{},
    handleSubmit:()=>{},
    handleBooking:()=>{}
})

export  const  CardProvider=({children})=>{
    const [selectedMovie,setSelectedMovie]=useState(null)
    const navigate=useNavigate()


    // Accepts the full movie object so it works from Home, Popular, or Upcoming
    const handleSubmit = (movie) => {
      setSelectedMovie(movie);
      navigate(`/movie/${movie.id}`);
    };

    // const handleBooking=(movieId) => {
    //   navigate(`/book/${movieId}`);
    // };

    // Inside CardContext.jsx
    const handleBooking = (movieId) => {
    navigate(`/select-theater/${movieId}`);
  };

  return(
    <CardContext.Provider value={{selectedMovie,handleSubmit,setSelectedMovie,handleBooking}}>
        {children}
    </CardContext.Provider>
  )
}

export default CardContext