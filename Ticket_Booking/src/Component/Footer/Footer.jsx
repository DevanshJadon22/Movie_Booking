import React from 'react'
import { useMatch } from 'react-router-dom'

function Footer() {
    const isMoviePage=Boolean(useMatch('/movie/:id'));
    const background=isMoviePage?'bg-transparent':'bg-black'
  return (
    <footer className={`w-full mt-auto pb-10 pt-5 ${background}`} >
        <div className='flex flex-col w-8/10 mx-auto gap-3'>
            <div className='flex gap-10 justify-between'>
                <div className='w-6/10'>Lorem ipsum dolor sit amet consectetur adipisicing elit. 
                Provident deleniti eum praesentium recusandae eos porro, placeat illum non, unde nobis asperiores qui eligendi consequuntur dicta hic similique veritatis laudantium sequi quisquam. Alias quisquam blanditiis quis et in vel autem, iure debitis nulla molestias dicta dolorem accusamus magnam deserunt odit, reprehenderit 
                corrupti molestiae explicabo nobis rerum tempore earum doloremque. Sunt
                </div>
                <div className=' flex gap-15'>
                    <div className='flex flex-col'>
                    <h3>Company</h3>
                    <ul>
                        <li>Home</li>
                        <li>About us</li>
                        <li>Contact Us</li>
                        <li>Privacy Policy</li>
                    </ul>
                    
                </div>
                <div className='flex flex-col'>
                    <h3>Get In Touch</h3>
                    <ul>
                        <li>+123 45778</li>
                        <li>Aexample@gmail.com</li>
                    </ul>
                </div>
                </div>
            </div>
            <div className='bg-white w-full h-1 mx-auto'></div>
            <div className='mx-auto'>CopyRight 2026&copy; TicketBooking. All Right Reserved.</div>
        </div>
    </footer>
  )
}

export default Footer
