import React, { useContext } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { Show, SignInButton, UserButton } from "@clerk/react";
import { Ticket, ShieldCheck } from "lucide-react";
import { AuthContext } from "../../Context/AuthContext";

function Header() {
  const { isAdmin } = useContext(AuthContext);
  const navigate = useNavigate();

  const linkclass = ({ isActive }) =>
    isActive
      ? "text-rose-500 font-semibold"
      : "text-gray-200 hover:text-rose-400 transition-colors";

  return (
    <div className="flex flex-col pb-6">
      <div className="flex gap-2 mt-6 items-center justify-between px-8">
        <NavLink to="/" className="text-2xl font-bold tracking-tight">
          <span className="text-rose-500">Quick</span>Show
        </NavLink>

        <ul className="flex gap-8 bg-white/5 backdrop-blur-md border border-white/15 rounded-full px-8 py-2.5">
          <li><NavLink to="/" end className={linkclass}>Home</NavLink></li>
          <li><NavLink to="/popular" className={linkclass}>Popular Movies</NavLink></li>
          <li><NavLink to="/booking" className={linkclass}>Bookings</NavLink></li>
          <li><NavLink to="/upcoming" className={linkclass}>Upcoming</NavLink></li>
          {isAdmin && (
            <li>
              <NavLink to="/admin" className={linkclass}>
                Admin
              </NavLink>
            </li>
          )}
        </ul>

        <div className="flex items-center gap-4">
          {/* Core 3: <Show when="signed-out"> replaces <SignedOut> */}
          <Show when="signed-out">
            <SignInButton mode="modal">
              <button className="bg-rose-500 hover:bg-rose-600 text-white px-5 py-2 rounded-full text-sm font-medium transition cursor-pointer">
                Login
              </button>
            </SignInButton>
          </Show>

          {/* Core 3: <Show when="signed-in"> replaces <SignedIn> */}
          <Show when="signed-in">
            <UserButton>
              <UserButton.MenuItems>
                <UserButton.Action
                  label="My Bookings"
                  labelIcon={<Ticket className="w-4 h-4" />}
                  onClick={() => navigate("/booking")}
                />
                {isAdmin && (
                  <UserButton.Action
                    label="Admin Dashboard"
                    labelIcon={<ShieldCheck className="w-4 h-4" />}
                    onClick={() => navigate("/admin")}
                  />
                )}
              </UserButton.MenuItems>
            </UserButton>
          </Show>
        </div>
      </div>
    </div>
  );
}

export default Header;