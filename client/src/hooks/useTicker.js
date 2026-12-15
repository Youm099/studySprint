import { useEffect, useRef } from "react";

export default function useTicker(callback, ms) {
  const latest = useRef(callback);
  useEffect(() => {
    latest.current = callback;
  });
  useEffect(() => {
    const worker = new Worker(new URL("./ticker.js", import.meta.url), { type: "module" });
    worker.onmessage = () => latest.current();
    worker.postMessage(ms);
    return () => worker.terminate();
  }, [ms]);
}