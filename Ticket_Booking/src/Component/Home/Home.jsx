// import React from 'react'
// import useMovie from '../../Hook/UseMovie'
// import Card from '../Card/Card';
// import Loading from '../Loading/Loading';

// function Home() {
//   const {movies,loading,error}=useMovie();
//   console.log(movies);
//   console.log(loading)
//   return (
//     <div className='flex flex-col p-5 my-8 gap-5 '>
//       <h1 className='px-20 text-3xl'>Now Showing</h1>
//       {loading? <Loading/> : 
//         <div className='grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 mx-13'>
//           {movies.map((movie)=>(
//             <Card key={movie.id} movie={movie}/>
//           ))}
//       </div>
//     }
//     {error}  
//     </div>
//   )
// }

// export default Home


import React, { useState, useEffect } from 'react';
import useMovie from '../../Hook/UseMovie';
import Card from '../Card/Card';
import Loading from '../Loading/Loading';


function Home() {
  const { movies = [], loading, error } = useMovie();
  const [minDelayDone, setMinDelayDone] = useState(false);

  useEffect(() => {
    // Wait 2000ms (2 seconds) before allowing cards to render
    const timer = setTimeout(() => {
      setMinDelayDone(true);
    }, 100);

    // Cleanup: cancels the timer if the user navigates away before 2 seconds
    return () => clearTimeout(timer);
  }, []);

  // Stay in loading state until BOTH the API finishes AND 2 seconds have passed
  const isLoading = loading || !minDelayDone;

  return (
      <div className="flex-1 flex flex-col p-5 my-8 gap-5">
      <h1 className="px-4 md:px-20 text-3xl font-semibold">Now Showing</h1>

      {isLoading ? (
        <div className="flex-1 flex items-center justify-center">
          <Loading />
        </div>
      ) : error ? (
        <div className="flex-1 flex items-center justify-center text-red-400 text-lg">
          Failed to load movies: {error}
        </div>
      ) : movies.length === 0 ? (
        <div className="flex-1 flex items-center justify-center text-gray-400 text-lg">
          No movies available right now.
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 mx-13">
          {movies.map((movie) => (
            <Card key={movie.id} movie={movie}/>
          ))}
        </div>
      )}
    </div>
  );
}

export default Home;