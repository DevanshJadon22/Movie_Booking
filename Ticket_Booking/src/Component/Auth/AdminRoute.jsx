import { useContext } from "react";
import { Navigate } from "react-router-dom";
import { AuthContext } from "../../Context/AuthContext";
import Loading from "../Loading/Loading";

export default function AdminRoute({ children }) {
  const { isSignedIn, isLoaded, isAdmin } = useContext(AuthContext);

  if (!isLoaded) return <Loading />;
  if (!isSignedIn || !isAdmin) return <Navigate to="/" replace />;

  return children;
}