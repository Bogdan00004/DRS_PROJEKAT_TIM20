import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { pocetnaStrana } from "../utils/format";

// Prijava i registracija: prijavljenog korisnika vodi tamo gde je krenuo (ako ga je
// ProtectedRoute poslao na prijavu), inace na pocetnu stranu za njegovu ulogu
export default function GuestRoute({ children }) {
  const { user, loading } = useAuth();
  const from = useLocation().state?.from;
  if (loading) return <p className="center">Učitavanje...</p>;
  if (user) {
    const cilj = from ? `${from.pathname}${from.search || ""}` : pocetnaStrana(user);
    return <Navigate to={cilj} replace />;
  }
  return children;
}
