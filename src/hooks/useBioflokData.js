import { useState, useEffect, useCallback, useRef } from 'react';
import {
  fbRestGet,
  fbRestPut,
  isJsonResponse,
  normalizeFirebaseReading,
  computeWaterCondition,
} from '../services/firebase';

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
    firmwareVersion: 'v1.2.0',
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
  const [backendMode, setBackendMode] = useState('detecting'); // 'detecting' | 'server' | 'firebase'
  const wsRef = useRef(null);
  const toastTimerRef = useRef(null);
  const lastFirebaseSignatureRef = useRef('');
  const lastFirebaseChangeAtRef = useRef(Date.now());

  const showToast = useCallback((message, type = 'info') => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ message, type, id: Date.now() });
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, 4500);
  }, []);

  // Fetch directly from Firebase Realtime Database (used on Vercel / when local Express server isn't running)
  const fetchFromFirebase = useCallback(async (targetRange = range) => {
    try {
      const [latestRaw, pumpsRaw, settingsRaw, historyRaw] = await Promise.all([
        fbRestGet('bioflok/latest').catch(() => null),
        fbRestGet('bioflok/pumps').catch(() => null),
        fbRestGet('bioflok/settings').catch(() => null),
        fbRestGet('bioflok/history', 'orderBy="$key"&limitToLast=150').catch(() => null),
      ]);

      const historyList = [];
      if (historyRaw && typeof historyRaw === 'object') {
        Object.entries(historyRaw).forEach(([key, val]) => {
          const item = normalizeFirebaseReading(val, key);
          if (item) historyList.push(item);
        });
      }

      const normalizedLatest = normalizeFirebaseReading(latestRaw, 'latest') ||
        historyList[historyList.length - 1] ||
        DEFAULT_STATE.latest;

      // Track live updates from ESP32 via Firebase signature changes
      const sig = JSON.stringify([
        latestRaw?.timestamp,
        latestRaw?.recordedAt,
        normalizedLatest.temperature,
        normalizedLatest.ph,
        normalizedLatest.waterLevel,
      ]);
      if (sig !== lastFirebaseSignatureRef.current) {
        lastFirebaseSignatureRef.current = sig;
        lastFirebaseChangeAtRef.current = Date.now();
      }

      const secondsAgo = Math.max(0, Math.floor((Date.now() - lastFirebaseChangeAtRef.current) / 1000));
      const isEsp32 = normalizedLatest.source === 'esp32';
      const previous =
        historyList.length >= 2 ? historyList[historyList.length - 2] : normalizedLatest;

      const pumps = {
        drainPump: Boolean(pumpsRaw?.drainPump),
        drainStartedAt: pumpsRaw?.drainStartedAt || null,
        fillPump: Boolean(pumpsRaw?.fillPump),
        fillStartedAt: pumpsRaw?.fillStartedAt || null,
        updatedAt: pumpsRaw?.updatedAt || new Date().toISOString(),
        interlockActive: true,
        controlMode: 'MANUAL',
      };

      const condition = computeWaterCondition(normalizedLatest, settingsRaw || {});

      setState((prev) => ({
        ...prev,
        latest: normalizedLatest,
        deltas: {
          temperature: Number((normalizedLatest.temperature - previous.temperature).toFixed(1)),
          ph: Number((normalizedLatest.ph - previous.ph).toFixed(1)),
          waterLevel: Number((normalizedLatest.waterLevel - previous.waterLevel).toFixed(1)),
          roomTemp: Number((normalizedLatest.roomTemp - previous.roomTemp).toFixed(1)),
          airHumidity: Number((normalizedLatest.airHumidity - previous.airHumidity).toFixed(1)),
          turbidity: Number((normalizedLatest.turbidity - previous.turbidity).toFixed(1)),
        },
        connection: {
          online: Boolean(latestRaw),
          esp32Connected: isEsp32,
          simulationMode: !isEsp32,
          firebaseEnabled: true,
          firebaseConnected: true,
          secondsAgo,
          lastEsp32SeenAt: isEsp32 ? lastFirebaseChangeAtRef.current : null,
        },
        pumps,
        condition,
        recentReadings: [...historyList].reverse().slice(0, 5),
        device: {
          name: normalizedLatest.deviceName || settingsRaw?.deviceName || prev.device.name,
          firmwareVersion:
            normalizedLatest.firmwareVersion || settingsRaw?.firmwareVersion || prev.device.firmwareVersion,
          ipAddress: normalizedLatest.ipAddress || settingsRaw?.ipAddress || prev.device.ipAddress,
          lastUpdate: normalizedLatest.recordedAt,
        },
      }));

      // Slice history according to selected period
      const sliceMap = { '1h': 25, '6h': 60, '12h': 100, '24h': 150 };
      const maxPts = sliceMap[targetRange] || 25;
      setHistory(historyList.slice(-maxPts));
    } catch {
      setState((prev) => ({
        ...prev,
        connection: {
          ...prev.connection,
          online: false,
          firebaseConnected: false,
        },
      }));
    }
  }, [range]);

  const fetchState = useCallback(async () => {
    if (backendMode === 'firebase') {
      await fetchFromFirebase(range);
      return;
    }
    try {
      const res = await fetch('/api/state');
      if (isJsonResponse(res)) {
        const data = await res.json();
        setBackendMode('server');
        setState(data);
        return;
      }
      // Local Express backend not present (e.g. hosted on Vercel) -> switch to direct Firebase
      setBackendMode('firebase');
      await fetchFromFirebase(range);
    } catch {
      setBackendMode('firebase');
      await fetchFromFirebase(range);
    }
  }, [backendMode, fetchFromFirebase, range]);

  const fetchHistory = useCallback(
    async (targetRange = range) => {
      if (backendMode === 'firebase') {
        await fetchFromFirebase(targetRange);
        return;
      }
      try {
        const res = await fetch(`/api/history?range=${encodeURIComponent(targetRange)}`);
        if (isJsonResponse(res)) {
          const json = await res.json();
          setHistory(json.data || []);
        }
      } catch {
        // ignore transient errors
      }
    },
    [backendMode, fetchFromFirebase, range]
  );

  useEffect(() => {
    fetchState();
  }, [fetchState]);

  useEffect(() => {
    if (backendMode !== 'detecting') {
      fetchHistory(range);
    }
  }, [range, backendMode, fetchHistory]);

  // Live subscription: WebSocket when using local server, or 3s Firebase polling when on Vercel
  useEffect(() => {
    if (backendMode === 'firebase') {
      const poll = setInterval(() => {
        fetchFromFirebase(range);
      }, 3000);
      return () => clearInterval(poll);
    }

    if (backendMode !== 'server') return;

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
  }, [backendMode, range, fetchHistory, fetchFromFirebase, showToast]);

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
        // Try local Express server first when in server mode
        if (backendMode !== 'firebase') {
          try {
            const res = await fetch('/api/pumps', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ pump, active: nextActive }),
            });
            if (isJsonResponse(res) || res.status === 409 || res.status === 400) {
              const data = await res.json();
              if (!res.ok) {
                showToast(data.error || 'Gagal mengubah status pompa.', 'error');
                return false;
              }
              setState((prev) => ({ ...prev, pumps: data.pumps }));
              showToast(data.message, 'success');
              return true;
            }
          } catch {
            // Fall through to direct Firebase control
          }
        }

        // Direct Firebase Realtime Database control (for Vercel / mobile anywhere)
        const current = (await fbRestGet('bioflok/pumps')) || state.pumps;
        const drainNow = Boolean(current?.drainPump);
        const fillNow = Boolean(current?.fillPump);

        // Strict INTERLOCK check
        if (pump === 'drain' && nextActive && fillNow) {
          showToast(
            'Interlock Aktif: Matikan Pompa Pengisian terlebih dahulu sebelum mengaktifkan Pompa Pengurasan.',
            'error'
          );
          return false;
        }
        if (pump === 'fill' && nextActive && drainNow) {
          showToast(
            'Interlock Aktif: Matikan Pompa Pengurasan terlebih dahulu sebelum mengaktifkan Pompa Pengisian.',
            'error'
          );
          return false;
        }

        const nowIso = new Date().toISOString();
        const nextPumps = {
          drainPump: pump === 'drain' ? nextActive : drainNow,
          drainStartedAt:
            pump === 'drain' ? (nextActive ? nowIso : null) : (current?.drainStartedAt || null),
          fillPump: pump === 'fill' ? nextActive : fillNow,
          fillStartedAt:
            pump === 'fill' ? (nextActive ? nowIso : null) : (current?.fillStartedAt || null),
          updatedAt: nowIso,
          interlockActive: true,
          controlMode: 'MANUAL',
        };

        await fbRestPut('bioflok/pumps', nextPumps);
        setBackendMode('firebase');
        setState((prev) => ({ ...prev, pumps: nextPumps }));
        showToast(
          nextActive
            ? `${pump === 'drain' ? 'Pompa Pengurasan' : 'Pompa Pengisian'} diaktifkan secara manual.`
            : `${pump === 'drain' ? 'Pompa Pengurasan' : 'Pompa Pengisian'} dimatikan.`,
          'success'
        );
        return true;
      } catch {
        showToast('Tidak dapat terhubung ke server IoT maupun Firebase.', 'error');
        return false;
      } finally {
        setLoadingPump(false);
      }
    },
    [backendMode, showToast, state.pumps]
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
