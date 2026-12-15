import { useState } from "react";
import { Link } from "react-router";
import { api } from "../api.js";

export default function AuthPage({ mode, onAuth }) {
  const [error, setError] = useState("");
  const register = mode === "register";

  async function submit(event) {
    event.preventDefault();
    try {
      const body = Object.fromEntries(new FormData(event.target));
      const data = await api(`/auth/${mode}`, "POST", body);
      onAuth(data.user);
    } catch (e) {
      setError(e.message);
    }
  }

  return (
    <main className={register ? "auth" : "auth login"}>
      <h1>StudySprint</h1>
      <p className="muted">Study quietly, in good company.</p>
      <form onSubmit={submit} className="stack">
        {register && <label>Username<input name="username" required minLength={2} maxLength={30} /></label>}
        <label>Email<input name="email" type="email" required /></label>
        <label>Password<input name="password" type="password" required minLength={register ? 8 : 1} /></label>
        {error && <p className="error" role="alert">{error}</p>}
        <button>{register ? "Create account" : "Log in"}</button>
      </form>
      <p>
        {register ? <Link to="/login">I already have an account</Link> : <Link to="/register">Create an account</Link>}
      </p>
    </main>
  );
}
