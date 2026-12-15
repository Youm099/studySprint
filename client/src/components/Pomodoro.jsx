import { useEffect, useRef, useState } from "react";
import useTicker from "../hooks/useTicker.js";

const FOCUS = 50 * 60;
const CYCLE = 60 * 60; // 50 focus + 10 break
const KEY = "studysprint.timerStart";

export default function Pomodoro() {
  const [start, setStart] = useState(() => Number(localStorage.getItem(KEY)) || null);
  const [now, setNow] = useState(Date.now);
  const audio = useRef(null);
  const lastPhase = useRef(null);

  const elapsed = start ? Math.max(0, Math.floor((now - start) / 1000)) % CYCLE : 0;
  const focusing = elapsed < FOCUS;
  const left = focusing ? FOCUS - elapsed : CYCLE - elapsed;
  const clock = `${String(Math.floor(left / 60)).padStart(2, "0")}:${String(left % 60).padStart(2, "0")}`;

  useTicker(() => setNow(Date.now()), 1000);

  // Browsers only allow sound after a click, including after a refresh
  function unlockAudio() {
    audio.current ??= new AudioContext();
    audio.current.resume();
  }
  useEffect(() => {
    window.addEventListener("click", unlockAudio);
    return () => window.removeEventListener("click", unlockAudio);
  }, []);

  function chime() {
    const ctx = audio.current;
    if (!ctx) return;
    [523, 659, 784].forEach((pitch, i) => {
      const tone = ctx.createOscillator();
      const gain = ctx.createGain();
      const at = ctx.currentTime + i * 0.25;
      tone.frequency.value = pitch;
      gain.gain.setValueAtTime(0.12, at);
      gain.gain.exponentialRampToValueAtTime(0.001, at + 1.2);
      tone.connect(gain).connect(ctx.destination);
      tone.start(at);
      tone.stop(at + 1.2);
    });
  }

  useEffect(() => {
    if (!start) {
      lastPhase.current = null;
      return;
    }
    if (lastPhase.current !== null && lastPhase.current !== focusing) chime();
    lastPhase.current = focusing;
  }, [start, focusing]);

  function toggle() {
    unlockAudio();
    if (start) {
      localStorage.removeItem(KEY);
      setStart(null);
    } else {
      const time = Date.now();
      localStorage.setItem(KEY, time);
      setNow(time);
      setStart(time);
    }
  }

  return (
    <div className="timer">
      <span className="time">{start ? clock : "50:00"}</span>
      <span className="muted">{!start ? "Ready when you are" : focusing ? "Focus" : "Break"}</span>
      <button onClick={toggle}>{start ? "Stop" : "Start"}</button>
    </div>
  );
}
