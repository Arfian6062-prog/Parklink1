/** Riwayat akses: state React + localStorage (bila tersedia). */
import { useCallback, useEffect, useState } from 'react';
import { AccessLog, RESULT_LABEL, SAMPLE_LOGS } from './data';

const KEY = 'parklink.logs.v2';

function load(): AccessLog[] {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed.filter((e) => e && typeof e.id === 'string' && e.code in RESULT_LABEL);
    }
  } catch { /* penyimpanan tidak tersedia */ }
  return [...SAMPLE_LOGS];
}

export function useAccessLog() {
  const [logs, setLogs] = useState<AccessLog[]>(load);
  const [persisted, setPersisted] = useState(true);
  useEffect(() => {
    try { window.localStorage.setItem(KEY, JSON.stringify(logs)); setPersisted(true); }
    catch { setPersisted(false); }
  }, [logs]);
  const addLog = useCallback((entry: AccessLog) => setLogs((l) => [entry, ...l].slice(0, 200)), []);
  const resetLogs = useCallback(() => setLogs([...SAMPLE_LOGS]), []);
  return { logs, addLog, resetLogs, persisted };
}
