import { createContext, useContext, useEffect, useState } from "react";
import { io } from "socket.io-client";
import { API_URL, TOKEN_KEY } from "../api/client";
import { useAuth } from "./AuthContext";

const SocketContext = createContext(null);

// poruke kojima server odbija vezu zbog tokena (engine/app/sockets/events.py)
const GRESKE_TOKENA = ["Neispravan ili istekao token", "Token je opozvan", "Korisnik ne postoji"];
const PONOVO_POSLE_MS = 5000;

// Pravilo: ko slusa dogadjaj, u useEffect radi socket.on(...) i u cleanup-u socket.off(...)
export function SocketProvider({ children }) {
  const { token, refreshUser } = useAuth();
  const [socket, setSocket] = useState(null);

  useEffect(() => {
    if (!token) return;
    const s = io(API_URL, { auth: { token } });
    let tajmer = null;

    s.on("connect_error", (err) => {
      // s.active: prekid mreze, klijent sam pokusava ponovo
      if (s.active) return;
      if (GRESKE_TOKENA.includes(err.message)) {
        // isto kao 401 na API-ju: token vise ne vazi, korisnik se odjavljuje
        localStorage.removeItem(TOKEN_KEY);
        window.dispatchEvent(new Event("drs:logout"));
      } else {
        // greska na serveru: novi pokusaj kasnije
        tajmer = setTimeout(() => s.connect(), PONOVO_POSLE_MS);
      }
    });

    // odluka admina o zahtevu za autora (Issue #12): nova uloga i status se vide odmah,
    // na bilo kojoj stranici (npr. link "Nova staza" u meniju)
    s.on("role_request_decided", () => refreshUser().catch(() => {}));

    setSocket(s);
    return () => {
      clearTimeout(tajmer);
      s.disconnect();
      setSocket(null);
    };
  }, [token, refreshUser]);

  return <SocketContext.Provider value={socket}>{children}</SocketContext.Provider>;
}

export const useSocket = () => useContext(SocketContext);
