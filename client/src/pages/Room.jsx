import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams, Link } from "react-router";
import { api } from "../api.js";
import useTicker from "../hooks/useTicker.js";
import Pomodoro from "../components/Pomodoro.jsx";

const color = (id) => `hsl(${(id * 137) % 360} 75% 70%)`; // one colour per student

export default function Room({ user }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState(null);
  const gone = useRef(false);

  function fail(e) {
    if (e.status) setData(null); // a network blip keeps the room on screen
    setError(e.message);
  }

  async function enter() {
    if (gone.current) return;
    try {
      await api(`/rooms/${id}/join`, "POST");
      setData(await api(`/rooms/${id}`));
      setError("");
    } catch (e) {
      fail(e);
    }
  }

  async function refresh() {
    if (gone.current) return;
    try {
      setData(await api(`/rooms/${id}`));
      setError("");
    } catch (e) {
      if (e.status === 403) await enter();
      else fail(e);
    }
  }

  useEffect(() => {
    gone.current = false;
    enter();
    return () => {
      gone.current = true;
    };
  }, [id]);

  useTicker(refresh, 10000);
  useTicker(() => {
    if (!gone.current) {
      api(`/rooms/${id}/heartbeat`, "POST").catch((e) => e.status === 409 && enter());
    }
  }, 20000);

  async function act(path, method, body) {
    try {
      await api(path, method, body);
      await refresh();
    } catch (e) {
      setError(e.message);
    }
  }

  async function leave() {
    gone.current = true;
    await api(`/rooms/${id}/leave`, "POST").catch(() => { });
    navigate("/");
  }

  async function addTask(event) {
    event.preventDefault();
    const form = event.target;
    await act(`/rooms/${id}/tasks`, "POST", { title: form.title.value });
    form.reset();
  }

  if (!data) {
    return (
      <main className="center">
        <p>{error || "Entering the room…"}</p>
        <Link to="/">Back to rooms</Link>
      </main>
    );
  }

  const { room, members } = data;
  const mine = members.find((m) => m.id === user.id);
  const other = members.find((m) => m.id === selected && m.id !== user.id);

  return (
    <main className="page">
      <header>
        <div>
          <h1>{room.name}</h1>
          <span className="muted">{room.goal} ({members.length} of {room.capacity} here)</span>
        </div>
        <button className="quiet" onClick={leave}>Leave room</button>
      </header>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="columns">
        <section className="sky">
          <Pomodoro />
          {members.map((m, i) => (
            <button
              key={m.id}
              className="planet"
              style={{ "--a": `${(i * 360) / members.length}deg`, "--c": color(m.id) }}
              onClick={() => setSelected(m.id)}
            >
              <i />
              {m.id === user.id ? "You" : m.username}
            </button>
          ))}
        </section>
        <aside className="card">
          <h2>Your tasks</h2>
          <form onSubmit={addTask} className="row">
            <input name="title" aria-label="New task" placeholder="What will you work on?" required maxLength={190} />
            <button>Add</button>
          </form>
          <ul>
            {mine?.tasks.map((task) => (
              <li key={task.id}>
                <label className="check">
                  <input
                    type="checkbox"
                    checked={task.isCompleted}
                    onChange={() => act(`/tasks/${task.id}`, "PATCH", { isCompleted: !task.isCompleted })}
                  />
                  <span className={task.isCompleted ? "done" : ""}>{task.title}</span>
                </label>
              </li>
            ))}
          </ul>
          {other ? (
            <>
              <h2 style={{ color: color(other.id) }}>{other.username}</h2>
              <ul>
                {other.tasks.map((task) => (
                  <li key={task.id}>{task.title} <span className="muted">{task.isCompleted ? "Done" : "In progress"}</span></li>
                ))}
              </ul>
              {other.tasks.length === 0 && <p className="muted">No tasks yet.</p>}
              {room.ownerId === user.id && (
                <button className="quiet" onClick={() => act(`/rooms/${id}/members/${other.id}`, "DELETE")}>
                  Remove from room
                </button>
              )}
            </>
          ) : (
            <p className="muted">Select a planet to see what someone is working on.</p>
          )}
        </aside>
      </div>
    </main>
  );
}
