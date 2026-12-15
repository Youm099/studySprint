import { useEffect, useState } from "react";
import { Routes, Route, Navigate } from "react-router";
import { api } from "./api.js";
import AuthPage from "./pages/AuthPage.jsx";
import Rooms from "./pages/Rooms.jsx";
import Room from "./pages/Room.jsx";

export default function App() {
  const [user, setUser] = useState(undefined); // undefined = still checking

  useEffect(() => {
    api("/auth/me").then((data) => setUser(data.user)).catch(() => setUser(null));
  }, []);

  if (user === undefined) return <p className="center">Loading…</p>;

  const guest = (page) => (user ? <Navigate to="/" replace /> : page);
  const priv = (page) => (user ? page : <Navigate to="/login" replace />);

  return (
    <Routes>
      <Route path="/login" element={guest(<AuthPage key="login" mode="login" onAuth={setUser} />)} />
      <Route path="/register" element={guest(<AuthPage key="register" mode="register" onAuth={setUser} />)} />
      <Route path="/" element={priv(<Rooms user={user} onLogout={() => setUser(null)} />)} />
      <Route path="/rooms/:id" element={priv(<Room user={user} />)} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
