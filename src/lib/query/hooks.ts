import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { queryClient } from './client';

// World Pulse
export function useWorldPulse(bbox?: [number, number, number, number], enabled = true) {
  return useQuery({
    queryKey: ['world-pulse', bbox],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (bbox) params.set('bbox', bbox.join(','));
      const res = await fetch(`/api/world-pulse?${params}`);
      if (!res.ok) throw new Error('World Pulse fetch failed');
      return res.json();
    },
    enabled,
    refetchInterval: 180_000, // 3min
  });
}

// Region Dossier
export function useRegionDossier(lat: number, lng: number, enabled = true) {
  return useQuery({
    queryKey: ['region-dossier', lat, lng],
    queryFn: async () => {
      const res = await fetch(`/api/region-dossier?lat=${lat}&lng=${lng}`);
      if (!res.ok) throw new Error('Region dossier fetch failed');
      return res.json();
    },
    enabled: enabled && lat !== 0 && lng !== 0,
  });
}

// Operational Fusion
export function useOperationalFusion(params?: { lat?: number; lng?: number; radius?: number }) {
  return useQuery({
    queryKey: ['fusion', params],
    queryFn: async () => {
      const searchParams = new URLSearchParams();
      if (params?.lat) searchParams.set('lat', String(params.lat));
      if (params?.lng) searchParams.set('lng', String(params.lng));
      if (params?.radius) searchParams.set('radius', String(params.radius));
      const res = await fetch(`/api/v1/fusion?${searchParams}`);
      if (!res.ok) throw new Error('Fusion fetch failed');
      return res.json();
    },
    enabled: !!params?.lat && !!params?.lng,
    refetchInterval: 60_000,
  });
}

// Routing
export function useRoute(origin: [number, number], destination: [number, number], profile = 'driving', enabled = true) {
  return useQuery({
    queryKey: ['route', origin, destination, profile],
    queryFn: async () => {
      const params = new URLSearchParams({
        origin: origin.join(','),
        destination: destination.join(','),
        profile,
      });
      const res = await fetch(`/api/route-providers?${params}`);
      if (!res.ok) throw new Error('Route fetch failed');
      return res.json();
    },
    enabled: enabled && origin.length === 2 && destination.length === 2,
  });
}

// Mutation: Create investigation
export function useCreateInvestigation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: Record<string, unknown>) => {
      const res = await fetch('/api/v1/investigations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error('Create investigation failed');
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['investigations'] });
    },
  });
}

// Mutation: Update investigation (offline queue via background sync)
export function useUpdateInvestigation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Record<string, unknown> }) => {
      const res = await fetch(`/api/v1/investigations/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error('Update investigation failed');
      return res.json();
    },
    onMutate: async ({ id, data }) => {
      // Optimistic update
      await qc.cancelQueries({ queryKey: ['investigations'] });
      const previous = qc.getQueryData(['investigations']);
      qc.setQueryData(['investigations'], (old: Array<Record<string, unknown>>) => old?.map(i => i.id === id ? { ...i, ...data } : i));
      return { previous };
    },
    onError: (err: Error, vars: unknown, context: { previous: unknown } | undefined) => {
      if (context?.previous) qc.setQueryData(['investigations'], context.previous);
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: ['investigations'] });
    },
  });
}

// CCTV Cameras
export function useCCTVCameras(bbox?: [number, number, number, number], enabled = true) {
  return useQuery({
    queryKey: ['cctv', bbox],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (bbox) params.set('bbox', bbox.join(','));
      const res = await fetch(`/api/cctv?${params}`);
      if (!res.ok) throw new Error('CCTV fetch failed');
      return res.json();
    },
    enabled,
    refetchInterval: 300_000, // 5min
  });
}

// FIRMS Fires
export function useFIRMSFires(bbox?: [number, number, number, number], enabled = true) {
  return useQuery({
    queryKey: ['fires', bbox],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (bbox) params.set('bbox', bbox.join(','));
      const res = await fetch(`/api/fires?${params}`);
      if (!res.ok) throw new Error('FIRMS fetch failed');
      return res.json();
    },
    enabled,
    refetchInterval: 180_000, // 3min
  });
}

// Earthquakes
export function useEarthquakes(bbox?: [number, number, number, number], enabled = true) {
  return useQuery({
    queryKey: ['earthquakes', bbox],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (bbox) params.set('bbox', bbox.join(','));
      const res = await fetch(`/api/earthquakes?${params}`);
      if (!res.ok) throw new Error('Earthquakes fetch failed');
      return res.json();
    },
    enabled,
    refetchInterval: 300_000, // 5min
  });
}