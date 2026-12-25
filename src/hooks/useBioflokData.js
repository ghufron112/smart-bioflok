import { useState, useEffect, useCallback, useRef } from 'react';

const DEFAULT_STATE = {
  latest: {
    temperature: 28.5,
    ph: 7.2,
    turbidity: 45,
    roomTemp: 30.1,
    airHumidity: 72.0,
    waterLevel: 70,
    recordedAt: new Date().toISOString(),
    source: 'simulation',
  },
  deltas: { temperature: 0.2, ph: 0.1, waterLevel: 0.5, roomTemp: 0.1, airHumidity: 0.5, turbidity: -1.0 },
  connection: {
    online: true,
    esp32Connected: false,
    simulationMode: true,
    secondsAgo: 12,
    lastEsp32SeenAt: null,
  },
  pumps: {
    drainPump: false,
    drainStartedAt: null,
    fillPump: false,
    fillStartedAt: null,
    updatedAt: new Date().toISOString(),
    interlockActive: true,
    controlMode: 'MANUAL',
  },
  condition: {
    status: 'Normal',
    message: 'Sistem bekerja dengan normal. Kualitas air dalam batas aman.',
    issues: [],
  },
  uptimeSeconds: 8100,
  recentReadings: [],
  device: {
    name: 'Smart Bioflok ESP32',
    firmwareVersion: 'v1.0.0',
    ipAddress: '192.168.1.100',
    lastUpdate: new Date().toISOString(),
  },
};

export function useBioflokData() {
  const [state, setState] = useState(DEFAULT_STATE);
  const [history, setHistory] = useState([]);
  const [range, setRange] = useState('1h');
  const [toast, setToast] = useState(null);
  const [loadingPump, setLoadingPump] = useState(false);
  const wsRef = useRef(null);
  const toastTimerRef = useRef(null);

  const showToast = useCallback((message, type = 'info') => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ message, type, id: Date.now() });
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, 4500);
  }, []);

  const fetchState = useCallback(async () => {
    try {
      const res = await fetch('/api/state');
      if (res.ok) {
        const data = await res.json();
        setState(data);
      }
    } catch {
      // keep existing state when offline
    }
  }, []);

  const fetchHistory = useCallback(async (targetRange = range) => {
    try {
      const res = await fetch(`/api/history?range=${encodeURIComponent(targetRange)}`);
      if (res.ok) {
        const json = await res.json();
        setHistory(json.data || []);
      }
    } catch {
      // ignore transient network errors
    }
  }, [range]);

  useEffect(() => {
    fetchState();
  }, [fetchState]);

  useEffect(() => {
    fetchHistory(range);
  }, [range, fetchHistory]);

  // Live WebSocket subscription
  useEffect(() => {
    let reconnectTimer;
    let isMounted = true;

    function connect() {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}/ws`;
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onmessage = (event) => {
        if (!isMounted) return;
        try {
          const msg = JSON.parse(event.data);
          if (msg.type === 'STATE_UPDATE' && msg.payload) {
            setState(msg.payload);
            // Refresh chart history smoothly when a new reading arrives
            fetchHistory(range);
          } else if (msg.type === 'ALERT_TRIGGERED' && Array.isArray(msg.payload)) {
            const first = msg.payload[0];
            if (first) {
              showToast(`Peringatan ${first.parameter}: ${first.value} (${first.conditionText})`, 'warning');
            }
          }
        } catch {
          // ignore malformed messages
        }
      };

      ws.onclose = () => {
        if (isMounted) {
          reconnectTimer = setTimeout(connect, 3000);
        }
      };
    }

    connect();
    return () => {
      isMounted = false;
      clearTimeout(reconnectTimer);
      if (wsRef.current) wsRef.current.close();
    };
  }, [range, fetchHistory, showToast]);

  // Increment local secondsAgo & uptime smoothly every second
  useEffect(() => {
    const timer = setInterval(() => {
      setState((prev) => ({
        ...prev,
        uptimeSeconds: prev.uptimeSeconds + 1,
        connection: {
          ...prev.connection,
          secondsAgo: prev.connection.secondsAgo + 1,
        },
      }));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const togglePump = useCallback(
    async (pump, nextActive) => {
      setLoadingPump(true);
      try {
        const res = await fetch('/api/pumps', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ pump, active: nextActive }),
        });
        const data = await res.json();
        if (!res.ok) {
          showToast(data.error || 'Gagal mengubah status pompa.', 'error');
          return false;
        }
        setState((prev) => ({ ...prev, pumps: data.pumps }));
        showToast(data.message, 'success');
        return true;
      } catch {
        showToast('Tidak dapat terhubung ke server IoT.', 'error');
        return false;
      } finally {
        setLoadingPump(false);
      }
    },
    [showToast]
  );

  return {
    state,
    history,
    range,
    setRange,
    togglePump,
    loadingPump,
    toast,
    showToast,
    refreshState: fetchState,
    refreshHistory: fetchHistory,
  };
}

export function formatTimeHM(isoString) {
  if (!isoString) return '--:--';
  const d = new Date(isoString);
  return d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', hour12: false }).replace('.', ':');
}

export function formatTimeHMS(isoString) {
  if (!isoString) return '--:--:--';
  const d = new Date(isoString);
  return d
    .toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })
    .replace(/\./g, ':');
}

export function formatUptime(totalSeconds) {
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  if (hrs > 0) return `${hrs} Jam ${mins} Menit`;
  return `${mins} Menit`;
}
