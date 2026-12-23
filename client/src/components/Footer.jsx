import { Link } from "react-router-dom";
import NightCamp from "./NightCamp";
import VideoBackground from "./VideoBackground";
import "./Footer.css";

export default function Footer({ strana }) {
  return (
    <footer className="podnozje">
      {strana === "/trails" ? (
        <div className="podnozje-okvir otvori-sliku">
          <VideoBackground src="/media/video/greben.mp4" poster="/media/video/greben.webp" className="podnozje-snimak" />
          <p className="podnozje-poruka">Vidimo se na&nbsp;vrhu.</p>
        </div>
      ) : (
        <NightCamp strana={strana} />
      )}
      <div className="podnozje-dno">
        <nav aria-label="Podnožje">
          <Link to="/trails">Sve staze</Link>
          <Link to="/popular">Popularne</Link>
        </nav>
        <Link to="/izvori" className="podnozje-izvori">Izvori fotografija i snimaka</Link>
      </div>
    </footer>
  );
}
