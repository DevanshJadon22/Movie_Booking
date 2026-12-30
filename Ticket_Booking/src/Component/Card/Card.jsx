import React, { useContext } from 'react'
import CardContext from '../../Context/CardContext';


function Card({movie}) {
    const posterUrl = movie.poster_path
    ? `https://image.tmdb.org/t/p/w500${movie.poster_path}`
    : 'https://via.placeholder.com/500x750?text=No+Poster';
    const {handleSubmit}=useContext(CardContext)
    const handleClick=()=>{
      handleSubmit(movie);
    }
      return (

    <div className='flex flex-col gap-4 items-center justify-center p-4 cursor-pointer' onClick={handleClick}>
      <img src={posterUrl} alt={movie.title} className='w-full aspect-2/3 object-cover object-center block' />
      <div className="flex flex-col flex-1 p-3 text-center">
        <h2 className="text-base font-semibold text-white line-clamp-2">
          {movie.title}
        </h2>

        {/* mt-auto pins the date to the bottom of every card */}
        <p className="mt-auto pt-2 text-sm text-gray-400">
          {movie.release_date || 'TBA'}
        </p>
      </div>
    </div>
  )
}

export default Card
