// Vlasnik: Aleksandar
import { useEffect, useState } from "react";
import { useSocket } from "../context/SocketContext";

// Issue #10: novi zahtevi stizu uzivo (dogadjaj role_request_new u sobi admins).
// Issue #12: ucitavanje liste (GET /admin/role-requests), dugmad Odobri i Odbij.
export default function AdminRequests() {
  const socket = useSocket();
  const [zahtevi, setZahtevi] = useState([]);

  useEffect(() => {
    if (!socket) return;
    const naNovi = (z) => setZahtevi((p) => (p.some((x) => x.id === z.id) ? p : [z, ...p]));
    socket.on("role_request_new", naNovi);
    return () => socket.off("role_request_new", naNovi);
  }, [socket]);

  return (
    <section>
      <h1>Zahtevi za ulogu autora</h1>
      <p>Novi zahtevi se pojavljuju ovde bez osvežavanja stranice.</p>
      {zahtevi.length === 0 ? (
        <p>Nema novih zahteva.</p>
      ) : (
        <ul className="card">
          {zahtevi.map((z) => (
            <li key={z.id}>
              {z.ime} {z.prezime} ({z.email}), {new Date(z.created_at).toLocaleString("sr-RS")}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
