import { useEffect, useRef, useState } from "react";

const MUTE_KEY = "staff-order-sound-muted";

export function useNewOrderAlerts() {
  const [muted, setMuted] = useState(false);
  const [newOrderIds, setNewOrderIds] = useState([]);
  const previousIds = useRef(null);
  const audio = useRef(null);
  const flashTimer = useRef(null);
  const highlightTimer = useRef(null);
  const title = useRef(null);

  const stopFlashing = () => {
    window.clearInterval(flashTimer.current);
    if (title.current && document.title === title.current.message) {
      document.title = title.current.original;
    }
    title.current = null;
  };

  useEffect(() => {
    setMuted(localStorage.getItem(MUTE_KEY) === "true");

    const enableAudio = () => {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext || localStorage.getItem(MUTE_KEY) === "true") return;
      audio.current ??= new AudioContext();
      if (audio.current.state === "suspended") {
        audio.current.resume().catch(() => {});
      }
    };

    if (navigator.userActivation?.hasBeenActive) enableAudio();
    document.addEventListener("click", enableAudio);
    document.addEventListener("keydown", enableAudio);
    return () => {
      document.removeEventListener("click", enableAudio);
      document.removeEventListener("keydown", enableAudio);
      if (audio.current) {
        audio.current.close().catch(() => {});
        audio.current = null;
      }
      window.clearTimeout(highlightTimer.current);
      stopFlashing();
    };
  }, []);

  const toggleMuted = () => {
    localStorage.setItem(MUTE_KEY, String(!muted));
    setMuted(!muted);
  };

  const notifyNewOrders = (orders) => {
    const priorIds = previousIds.current;
    previousIds.current = new Set(orders.map((order) => order.id));
    if (!priorIds || document.hidden) return;

    const ids = orders.filter((order) => !priorIds.has(order.id)).map((order) => order.id);
    if (!ids.length) return;

    const context = audio.current;
    if (!muted && context?.state === "running") {
      const oscillator = context.createOscillator();
      const volume = context.createGain();
      oscillator.frequency.value = 660;
      volume.gain.setValueAtTime(0.15, context.currentTime);
      volume.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.25);
      oscillator.connect(volume);
      volume.connect(context.destination);
      oscillator.start();
      oscillator.stop(context.currentTime + 0.25);
      oscillator.onended = () => {
        oscillator.disconnect();
        volume.disconnect();
      };
    }

    stopFlashing();
    title.current = { original: document.title, message: `(${ids.length}) New order` };
    document.title = title.current.message;
    flashTimer.current = window.setInterval(() => {
      const { original, message } = title.current;
      document.title = document.title === message ? original : message;
    }, 1000);

    setNewOrderIds((previous) => [...new Set([...previous, ...ids])]);
    window.clearTimeout(highlightTimer.current);
    highlightTimer.current = window.setTimeout(() => {
      stopFlashing();
      setNewOrderIds([]);
    }, 6000);
  };

  return { muted, toggleMuted, newOrderIds, notifyNewOrders };
}
