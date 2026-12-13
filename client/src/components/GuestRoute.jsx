import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

// Prijava i registracija: prijavljenog korisnika vodi na listu staza
export default function GuestRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <p className="center">Učitavanje...</p>;
  if (user) return <Navigate to="/trails" replace />;
  return children;
}
