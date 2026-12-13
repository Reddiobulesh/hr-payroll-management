import { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';

const RealtimeContext = createContext({
  connected: false,
  onlineCount: 1,
  syncTick: 0,
  lastEvent: null,
  toasts: [],
});

export function RealtimeProvider({ children }) {
  const [connected, setConnected] = useState(false);
  const [onlineCount, setOnlineCount] = useState(1);
  const [syncTick, setSyncTick] = useState(0);
  const [lastEvent, setLastEvent] = useState(null);
  const [toasts, setToasts] = useState([]);

  useEffect(() => {
    // In Vite dev mode, connect Socket.IO directly to the backend port so Vite's WS proxy
    // does not log transient ECONNRESET/ECONNABORTED errors during HMR or server restarts.
    const socketTarget =
      import.meta.env.VITE_SOCKET_URL ||
      (import.meta.env.DEV && window.location.port === '5173'
        ? `${window.location.protocol}//${window.location.hostname}:5000`
        : '/');

    const socket = io(socketTarget, {
      transports: ['polling', 'websocket'],
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1500,
      reconnectionDelayMax: 5000,
    });

    const pushToast = (title, body) => {
      const id = `${Date.now()}-${Math.random()}`;
      setToasts((prev) => [...prev.slice(-2), { id, title, body }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4000);
    };

    socket.on('connect', () => setConnected(true));
    socket.on('disconnect', () => setConnected(false));

    socket.on('presence:count', (data) => {
      if (data?.online) setOnlineCount(data.online);
    });

    socket.on('db:change', (payload) => {
      setSyncTick((t) => t + 1);
      setLastEvent(payload);
      if (payload?.message) {
        pushToast(`Live Update • ${payload.collection}`, payload.message);
      }
    });

    socket.on('presence:login', (payload) => {
      setSyncTick((t) => t + 1);
      if (payload?.name) {
        pushToast(
          'Session Active',
          `${payload.name} (${payload.role}) signed in${payload.hasSelfie ? ' with selfie' : ''}`
        );
      }
    });

    socket.on('mail:sent', (payload) => {
      setSyncTick((t) => t + 1);
      if (payload?.subject) {
        pushToast(`Real-Time Mail • ${payload.category}`, payload.message || payload.subject);
      }
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  return (
    <RealtimeContext.Provider value={{ connected, onlineCount, syncTick, lastEvent, toasts }}>
      {children}
    </RealtimeContext.Provider>
  );
}

export function useRealtime() {
  return useContext(RealtimeContext);
}
