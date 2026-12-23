import { useEffect, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { imgUrl } from "../utils/format";
// import NotificationBell from "./NotificationBell"; // Bogdan
import "./Navbar.css";

export default function Navbar() {
  const { user, logout, hasRole } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [otvoren, setOtvoren] = useState(false);
  const [sklonjena, setSklonjena] = useState(false);
  const zatvori = () => setOtvoren(false);

  // traka se sklanja pri skrolovanju nanize, a vraca cim se krene navise
  useEffect(() => {
    let staro = window.scrollY;
    const naSkrol = () => {
      const y = window.scrollY;
      const kraj = y + window.innerHeight > document.documentElement.scrollHeight - 80;
      if (y < 200 || kraj) setSklonjena(false);
      else if (Math.abs(y - staro) > 12) setSklonjena(y > staro);
      else return;
      staro = y;
    };
    window.addEventListener("scroll", naSkrol, { passive: true });
    return () => window.removeEventListener("scroll", naSkrol);
  }, []);

  useEffect(() => {
    if (!otvoren) return;
    const naTaster = (e) => e.key === "Escape" && setOtvoren(false);
    window.addEventListener("keydown", naTaster);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", naTaster);
      document.body.style.overflow = "";
    };
  }, [otvoren]);

  const odjava = async () => {
    zatvori();
    await logout();
    navigate("/login");
  };

  const linkovi = [
    ["/trails", "Staze"],
    ["/popular", "Popularne"],
    ...(hasRole("AUTOR") ? [["/trails/new", "Nova staza"]] : []),
    ...(hasRole("ADMIN")
      ? [["/admin/users", "Korisnici"], ["/admin/requests", "Zahtevi"], ["/admin/reports", "Izveštaji"]]
      : []),
  ];
  // zaglavlje je belo preko snimka i fotografija na vrhu strane
  const prekoSlike = pathname === "/trails" || pathname === "/profile" || /^\/trails\/\d+$/.test(pathname);

  return (
    <>
      <header className={`navbar${prekoSlike ? " preko-slike" : ""}`}>
        <Link to="/trails" className="navbar-logo">
          <span className="navbar-markacija" aria-hidden="true" />
          Planinarske staze
        </Link>
        <div className="navbar-desno">
          {user ? (
            <>
              {/* <NotificationBell /> – Bogdan */}
              <NavLink to="/profile" className="navbar-profil">
                <img src={imgUrl(user.slika_url)} alt="" className="navbar-avatar" />
                {user.ime}
              </NavLink>
              <button type="button" className="navbar-odjava" onClick={odjava}>Odjava</button>
            </>
          ) : (
            <>
              <NavLink to="/login">Prijava</NavLink>
              <NavLink to="/register">Registracija</NavLink>
            </>
          )}
        </div>
      </header>

      <nav className={`traka${otvoren ? " otvorena" : sklonjena ? " sklonjena" : ""}`} aria-label="Glavna navigacija">
        <div className="traka-linkovi" id="glavni-meni">
          {linkovi.map(([put, naziv], i) => (
            <NavLink key={put} to={put} end style={{ "--i": i }} onClick={zatvori}>{naziv}</NavLink>
          ))}
          <div className="traka-nalog" style={{ "--i": linkovi.length }}>
            {user ? (
              <>
                <NavLink to="/profile" onClick={zatvori}>Profil</NavLink>
                <button type="button" onClick={odjava}>Odjava</button>
              </>
            ) : (
              <>
                <NavLink to="/login" onClick={zatvori}>Prijava</NavLink>
                <NavLink to="/register" onClick={zatvori}>Registracija</NavLink>
              </>
            )}
          </div>
        </div>
        <button
          type="button"
          className="traka-dugme"
          aria-expanded={otvoren}
          aria-controls="glavni-meni"
          onClick={() => setOtvoren((o) => !o)}
        >
          {otvoren ? "Zatvori" : "Meni"}
        </button>
      </nav>
    </>
  );
}
