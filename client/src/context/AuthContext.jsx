import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { TOKEN_KEY } from "../api/client";
import * as authApi from "../api/auth";
import { getMe } from "../api/users";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const navigate = useNavigate();
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  const [user, setUser] = useState(null);
  // dok se ne ucita /users/me ne znamo da li je korisnik prijavljen
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem(TOKEN_KEY)));

  const ocisti = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setUser(null);
  }, []);

  // pri pokretanju: ako postoji token, ucitaj korisnika
  useEffect(() => {
    if (!localStorage.getItem(TOKEN_KEY)) return;
    let aktivno = true;
    getMe()
      .then((res) => aktivno && setUser(res.data))
      .catch(() => aktivno && ocisti())
      .finally(() => aktivno && setLoading(false));
    return () => {
      aktivno = false;
    };
  }, [ocisti]);

  // interceptor u api/client.js javlja 401 (istekao ili opozvan token)
  useEffect(() => {
    const naOdjavu = () => {
      ocisti();
      setLoading(false);
      navigate("/login", { replace: true });
    };
    // odjava u drugom tabu brise token iz localStorage; ovaj tab se tada odjavi odmah.
    // Posle promene lozinke drugi tab upise nov token; ovaj tab ga preuzima (i socket)
    const naPromenu = (e) => {
      // e.key je null kad se pozove localStorage.clear()
      if (e.key !== TOKEN_KEY && e.key !== null) return;
      const novi = localStorage.getItem(TOKEN_KEY);
      if (!novi) naOdjavu();
      else setToken(novi);
    };
    window.addEventListener("drs:logout", naOdjavu);
    window.addEventListener("storage", naPromenu);
    return () => {
      window.removeEventListener("drs:logout", naOdjavu);
      window.removeEventListener("storage", naPromenu);
    };
  }, [ocisti, navigate]);

  const login = useCallback(async (email, password) => {
    const res = await authApi.login(email, password);
    localStorage.setItem(TOKEN_KEY, res.data.token);
    setToken(res.data.token);
    setUser(res.data.user);
    return res.data.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } catch {
      // token je mozda vec istekao, odjava se svejedno radi lokalno
    }
    ocisti();
  }, [ocisti]);

  const refreshUser = useCallback(async () => {
    const res = await getMe();
    setUser(res.data);
    return res.data;
  }, []);

  // posle izmene profila ili slike server vraca azuriranog korisnika
  const updateUser = useCallback((noviPodaci) => setUser(noviPodaci), []);

  // posle promene lozinke server opoziva stare tokene i vraca nov
  const zameniToken = useCallback((novi) => {
    localStorage.setItem(TOKEN_KEY, novi);
    setToken(novi);
  }, []);

  const hasRole = useCallback((...uloge) => Boolean(user) && uloge.includes(user.uloga), [user]);

  const vrednost = useMemo(
    () => ({ user, token, loading, login, logout, refreshUser, updateUser, zameniToken, hasRole }),
    [user, token, loading, login, logout, refreshUser, updateUser, zameniToken, hasRole]
  );

  return <AuthContext.Provider value={vrednost}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
