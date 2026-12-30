
import useMovie from "../../Hook/useMovie";
import Loading from '../Loading/Loading'
import Card from '../Card/Card'

function Upcoming() {
  const{movies,loading,error}=useMovie('upcoming')
  return (
    <div className='flex flex-col p-5 my-8 gap-5 '>
      <h1 className='px-20 text-3xl'>Upcoming Movies</h1>
      {loading? <Loading/> : <div className='grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 mx-13'>
          {movies.map((movie)=>(
            <Card key={movie.id} movie={movie}/>
          ))}
      </div>}
    </div>
  )
}

export default Upcoming
