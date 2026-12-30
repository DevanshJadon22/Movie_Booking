import { createContext, useEffect, useState, useCallback } from "react";
import { useAuth, useUser } from "@clerk/react";

const API_URL = import.meta.env.VITE_API_URL;

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const { isSignedIn, isLoaded, getToken, signOut } = useAuth();
  const { user: clerkUser } = useUser();

  const [dbUser, setDbUser] = useState(null);
  const [roleLoading, setRoleLoading] = useState(false);

  // Sync Clerk session with MongoDB /api/auth/me to get role ("admin" | "user")
  useEffect(() => {
    if (!isLoaded) return;

    if (!isSignedIn) {
      setDbUser(null);
      return;
    }

    const syncUser = async () => {
      try {
        setRoleLoading(true);
        const token = await getToken();
        const res = await fetch(`${API_URL}/api/auth/me`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          const data = await res.json();
          setDbUser(data);
        }
      } catch (err) {
        console.error("Failed to sync user profile:", err);
      } finally {
        setRoleLoading(false);
      }
    };

    syncUser();
  }, [isLoaded, isSignedIn, getToken]);

  const getAuthToken = useCallback(async () => {
    if (!isSignedIn) return null;
    return await getToken();
  }, [isSignedIn, getToken]);

  const user = dbUser || (clerkUser
    ? {
        name: clerkUser.fullName || clerkUser.firstName || "User",
        email: clerkUser.primaryEmailAddress?.emailAddress,
        role: clerkUser.publicMetadata?.role || "user",
      }
    : null);

  const isAdmin = user?.role === "admin";

  return (
    <AuthContext.Provider
      value={{
        user,
        isSignedIn,
        isLoaded: isLoaded && !roleLoading,
        isAdmin,
        getAuthToken,
        logout: signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}