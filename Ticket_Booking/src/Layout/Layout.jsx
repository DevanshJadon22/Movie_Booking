
import Header from '../Component/Header/Header'
import { Outlet,useMatch } from 'react-router-dom'
import Footer from '../Component/Footer/Footer'
import { useContext } from 'react'
import CardContext from '../Context/CardContext'


function Layout() {
  const {selectedMovie}=useContext(CardContext)
  // Returns a match object ONLY when the Movie component route is active
  const isMoviePage = Boolean(useMatch('/movie/:id'));
 const backdropStyle =
    isMoviePage && selectedMovie?.backdrop_path
      ? {
          backgroundImage: `linear-gradient(to bottom, rgba(0, 0, 0, 0.85), rgba(0, 0, 0, 0.72), rgba(0, 0, 0, 0.95)), url(https://image.tmdb.org/t/p/w1280${selectedMovie.backdrop_path})`,
        }
      : {};
  return (
       <div className="relative min-h-screen flex flex-col bg-cover bg-center bg-no-repeat bg-fixed" style={backdropStyle} >
         <Header/>
          <main className='flex-1 flex-col '>
            <Outlet/>
          </main>
          <Footer/>
      </div>
  )
}

export default Layout
