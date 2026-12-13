import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { imgUrl } from "../utils/format";
// import NotificationBell from "./NotificationBell"; // Bogdan
import "./Navbar.css";

export default function Navbar() {
  const { user, logout, hasRole } = useAuth();
  const navigate = useNavigate();

  const odjava = async () => {
    await logout();
    navigate("/login");
  };

  return (
    <header className="navbar">
      <nav className="navbar-sadrzaj">
        <Link to="/trails" className="navbar-logo">Planinarske staze</Link>

        <div className="navbar-linkovi">
          <NavLink to="/trails" end>Staze</NavLink>
          <NavLink to="/popular">Popularne</NavLink>
          {hasRole("AUTOR") && <NavLink to="/trails/new">Nova staza</NavLink>}
          {hasRole("ADMIN") && (
            <>
              <NavLink to="/admin/users">Korisnici</NavLink>
              <NavLink to="/admin/requests">Zahtevi</NavLink>
              <NavLink to="/admin/reports">Izveštaji</NavLink>
            </>
          )}
        </div>

        <div className="navbar-desno">
          {user ? (
            <>
              {/* <NotificationBell /> – Bogdan */}
              <NavLink to="/profile" className="navbar-profil">
                <img src={imgUrl(user.slika_url)} alt="" className="navbar-avatar" />
                {user.ime}
              </NavLink>
              <button type="button" className="btn btn-sporedno" onClick={odjava}>Odjava</button>
            </>
          ) : (
            <>
              <NavLink to="/login">Prijava</NavLink>
              <NavLink to="/register" className="btn">Registracija</NavLink>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}
