'use client';

import { useCallback } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  loadWorldPulse,
  type WorldPulseClientPayload,
  type WorldPulseLoadResult,
} from '@/lib/world-pulse-client';

export type WorldPulseFeedState = {
  payload: WorldPulseClientPayload | null;
  loading: boolean;
  error: string | null;
};

/** Poll cadence for the shared feed (API caches ~90 s upstream). */
export const WORLD_PULSE_POLL_MS = 180_000;

const WORLD_PULSE_QUERY_KEY = ['world-pulse'] as const;

function reduceResult(prev: WorldPulseFeedState, result: WorldPulseLoadResult): WorldPulseFeedState {
  if (!result.ok) {
    return { payload: prev.payload, loading: false, error: 'No se pudo cargar World Pulse' };
  }
  if (!result.httpOk && result.payload?.status === 'unavailable') {
    return { payload: result.payload, loading: false, error: 'Fuentes globales no disponibles ahora' };
  }
  return { payload: result.payload, loading: false, error: null };
}

async function fetchWorldPulse(force = false): Promise<WorldPulseClientPayload | null> {
  const result = await loadWorldPulse({ force });
  if (!result.ok) {
    throw new Error('No se pudo cargar World Pulse');
  }
  if (!result.httpOk && result.payload?.status === 'unavailable') {
    throw new Error('Fuentes globales no disponibles ahora');
  }
  return result.payload;
}

/**
 * Dashboard-owned World Pulse feed: loads on mount and polls, independent of any panel being open.
 * Map pins, the World Pulse panel and the mobile menu badge all read this one state.
 */
export function useWorldPulseFeed(pollMs = WORLD_PULSE_POLL_MS) {
  const queryClient = useQueryClient();

  const { data: payload, isLoading, error, refetch } = useQuery({
    queryKey: WORLD_PULSE_QUERY_KEY,
    queryFn: () => fetchWorldPulse(false),
    staleTime: pollMs,
    gcTime: 5 * 60 * 1000,
    retry: 1,
    refetchInterval: pollMs,
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
  });

  const refresh = useCallback(async (options?: { force?: boolean; showSpinner?: boolean }) => {
    if (options?.force) {
      await queryClient.invalidateQueries({ queryKey: WORLD_PULSE_QUERY_KEY });
    }
    await refetch({ throwOnError: false });
  }, [queryClient, refetch]);

  return {
    payload: payload ?? null,
    loading: isLoading,
    error: error ? (error as Error).message : null,
    refresh,
  } as const;
}

export type WorldPulseFeed = ReturnType<typeof useWorldPulseFeed>;