import { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router";
import { api } from "../api.js";
import useTicker from "../hooks/useTicker.js";

export default function Rooms({ user, onLogout }) {
  const [rooms, setRooms] = useState(null);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const load = () =>
    api("/rooms").then((data) => setRooms(data.rooms)).catch((e) => setError(e.message));

  useEffect(() => {
    load();
  }, []);
  useTicker(load, 10000);

  async function create(event) {
    event.preventDefault();
    const body = Object.fromEntries(new FormData(event.target));
    body.capacity = Number(body.capacity);
    try {
      const { room } = await api("/rooms", "POST", body);
      navigate(`/rooms/${room.id}`);
    } catch (e) {
      setError(e.message);
    }
  }

  async function logout() {
    await api("/auth/logout", "POST");
    onLogout();
  }

  return (
    <main className="page">
      <header>
        <h1>StudySprint</h1>
        <span>{user.username} <button className="quiet" onClick={logout}>Log out</button></span>
      </header>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="columns">
        <section>
          <h2>Open rooms</h2>
          {rooms === null && <p className="muted">Loading rooms…</p>}
          {rooms?.length === 0 && <p className="muted">No rooms yet. Create one to start studying.</p>}
          {rooms?.map((room) => (
            <article key={room.id} className="card">
              <div>
                <h3>{room.name}</h3>
                <p>{room.description}</p>
                <p className="muted">Goal: {room.goal}</p>
              </div>
              <div className="seats">
                <span>{room.present} of {room.capacity} here</span>
                {room.present < room.capacity
                  ? <Link className="button" to={`/rooms/${room.id}`}>Join room</Link>
                  : <span className="muted">Full</span>}
              </div>
            </article>
          ))}
        </section>
        <form onSubmit={create} className="stack card">
          <h2>New room</h2>
          <label>Name<input name="name" placeholder="OS midterm review" required maxLength={190} /></label>
          <label>Description<input name="description" required maxLength={190} /></label>
          <label>Goal<input name="goal" required maxLength={190} /></label>
          <label>Seats<input name="capacity" type="number" min={2} max={50} defaultValue={4} required /></label>
          <button>Create room</button>
        </form>
      </div>
    </main>
  );
}
