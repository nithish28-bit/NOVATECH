// ============================================================
// Wi-Fi Band Analyzer — Live Data Hook
// React hook for polling backend telemetry with auto-refresh
// ============================================================

'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import type { Device, NetworkStats } from './types';
import { fetchLiveDevices, fetchLiveNetworkStats, fetchRouterStatus } from './api-client';
import type { BackendRouterStatus } from './api-client';
import { SAMPLE_DEVICES, INITIAL_NETWORK_STATS } from './data';

interface UseLiveDataResult {
  devices: Device[];
  networkStats: NetworkStats;
  routerStatus: BackendRouterStatus | null;
  isLive: boolean;
  isLoading: boolean;
  error: string | null;
  lastUpdate: Date | null;
  refresh: () => Promise<void>;
}

/**
 * Hook that polls the backend for live device and network data.
 * Falls back to sample data if the backend is unreachable.
 *
 * @param pollIntervalMs - Polling interval in ms (default 3000)
 * @param enabled - Whether to enable polling (default true)
 */
export function useLiveData(pollIntervalMs: number = 3000, enabled: boolean = true): UseLiveDataResult {
  const [devices, setDevices] = useState<Device[]>(SAMPLE_DEVICES);
  const [networkStats, setNetworkStats] = useState<NetworkStats>(INITIAL_NETWORK_STATS);
  const [routerStatus, setRouterStatus] = useState<BackendRouterStatus | null>(null);
  const [isLive, setIsLive] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetchData = useCallback(async () => {
    try {
      const [liveDevices, liveStats, liveRouter] = await Promise.all([
        fetchLiveDevices(),
        fetchLiveNetworkStats(),
        fetchRouterStatus(),
      ]);

      if (liveDevices.length > 0) {
        setDevices(liveDevices);
        setIsLive(true);
        setError(null);
      } else {
        // Keep showing sample data as fallback
        setIsLive(false);
        setError('No live devices found — showing sample data');
      }

      if (liveStats) {
        setNetworkStats(liveStats);
      }

      if (liveRouter) {
        setRouterStatus(liveRouter);
      }

      setLastUpdate(new Date());
    } catch (err) {
      console.warn('Live data fetch failed, using sample data:', err);
      setIsLive(false);
      setError('Backend unreachable — showing sample data');
    } finally {
      setIsLoading(false);
    }
  }, []);

  const refresh = useCallback(async () => {
    setIsLoading(true);
    await fetchData();
  }, [fetchData]);

  useEffect(() => {
    if (!enabled) return;

    // Initial fetch
    fetchData();

    // Start polling
    intervalRef.current = setInterval(fetchData, pollIntervalMs);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [fetchData, pollIntervalMs, enabled]);

  return {
    devices,
    networkStats,
    routerStatus,
    isLive,
    isLoading,
    error,
    lastUpdate,
    refresh,
  };
}
