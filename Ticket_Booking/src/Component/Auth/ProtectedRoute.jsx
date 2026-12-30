import { useContext } from "react";
import { RedirectToSignIn } from "@clerk/react";
import { AuthContext } from "../../Context/AuthContext";
import Loading from "../Loading/Loading";

export default function ProtectedRoute({ children }) {
  const { isSignedIn, isLoaded } = useContext(AuthContext);

  if (!isLoaded) return <Loading />;
  if (!isSignedIn) return <RedirectToSignIn />;

  return children;
}