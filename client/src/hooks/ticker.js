// Web Worker: its timer isn't slowed down when the tab is in the background
onmessage = (event) => setInterval(() => postMessage(null), event.data);
