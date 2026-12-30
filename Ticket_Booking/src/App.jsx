import "./App.css";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import Layout from "./Layout/Layout";
import Home from "./Component/Home/Home";
import Popular from "./Component/Popular/Popular";
import Upcoming from "./Component/Upcoming/Upcoming";
import Movie from "./Component/Movie/Movie";
import SelectTheater from "./Component/Theater/SelectTheater";
import SeatBooking from "./Component/SeatBooking/SeatBooking";
import Booking from "./Component/Booking/Booking";
import PaymentSuccess from "./Component/Booking/PaymentSuccess";
import AdminDashboard from "./Component/Admin/AdminDashboard";
import ProtectedRoute from "./Component/Auth/ProtectedRoute";
import AdminRoute from "./Component/Auth/AdminRoute";
import { CardProvider } from "./Context/CardContext";
import { AuthProvider } from "./Context/AuthContext";

const router = createBrowserRouter([
  {
    path: "/",
    element: (
      <AuthProvider>
        <CardProvider>
          <Layout />
        </CardProvider>
      </AuthProvider>
    ),
    children: [
      { path: "", element: <Home /> },
      { path: "popular", element: <Popular /> },
      { path: "upcoming", element: <Upcoming /> },
      { path: "movie/:id", element: <Movie /> },
      { path: "select-theater/:id", element: <SelectTheater /> },
      {
        path: "book/:id",
        element: (
          <ProtectedRoute>
            <SeatBooking />
          </ProtectedRoute>
        ),
      },
      {
        path: "payment-success",
        element: (
          <ProtectedRoute>
            <PaymentSuccess />
          </ProtectedRoute>
        ),
      },
      {
        path: "booking",
        element: (
          <ProtectedRoute>
            <Booking />
          </ProtectedRoute>
        ),
      },
      {
        path: "admin",
        element: (
          <AdminRoute>
            <AdminDashboard />
          </AdminRoute>
        ),
      },
    ],
  },
]);

function App() {
  return <RouterProvider router={router} />;
}

export default App;