'use client';

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { RouteSnapshot, RouteOption, Coordinate } from '@/lib/routing-shell';
import type { TrafficInsight } from '@/app/page';

export type NavigationMode = 'idle' | 'active' | 'simulation' | 'arrived';
export type NavigationGpsStatus = 'idle' | 'acquiring' | 'live' | 'degraded' | 'denied' | 'unavailable';

export interface NavigationState {
  // Route state
  routeSnapshot: RouteSnapshot | null;
  routeOptions: RouteOption[];
  routeLoading: boolean;
  routeError: string | null;
  trafficInsight: TrafficInsight | null;

  // Navigation state
  navigationActive: boolean;
  navigationMode: NavigationMode;
  navigationGpsStatus: NavigationGpsStatus;
  navigationBearing: number | null;
  navigationSpeedKmh: number | null;
  navigationCameraFollowing: boolean;
  navigationRerouting: boolean;
  navigationVoiceEnabled: boolean;
  navigationSimulationActive: boolean;
  navigationArrived: boolean;
  currentRouteStepIndex: number;
  gpsAccuracyMeters: number | null;
  userLocation: Coordinate | null;

  // Actions
  setRouteSnapshot: (_snapshot: RouteSnapshot | null) => void;
  setRouteOptions: (_options: RouteOption[]) => void;
  setRouteLoading: (_loading: boolean) => void;
  setRouteError: (_error: string | null) => void;
  setTrafficInsight: (_insight: TrafficInsight | null) => void;

  setNavigationActive: (_active: boolean) => void;
  setNavigationMode: (_mode: NavigationMode) => void;
  setNavigationGpsStatus: (_status: NavigationGpsStatus) => void;
  setNavigationBearing: (_bearing: number | null) => void;
  setNavigationSpeedKmh: (_speed: number | null) => void;
  setNavigationCameraFollowing: (_following: boolean) => void;
  setNavigationRerouting: (_rerouting: boolean) => void;
  setNavigationVoiceEnabled: (_enabled: boolean) => void;
  setNavigationSimulationActive: (_active: boolean) => void;
  setNavigationArrived: (_arrived: boolean) => void;
  setCurrentRouteStepIndex: (_index: number) => void;
  setGpsAccuracyMeters: (_meters: number | null) => void;
  setUserLocation: (_location: Coordinate | null) => void;

  // Reset
  resetNavigation: () => void;
}

export const useNavigationStore = create<NavigationState>()(
  persist(
    (set) => ({
      // Initial state
      routeSnapshot: null,
      routeOptions: [],
      routeLoading: false,
      routeError: null,
      trafficInsight: null,

      navigationActive: false,
      navigationMode: 'idle',
      navigationGpsStatus: 'idle',
      navigationBearing: null,
      navigationSpeedKmh: null,
      navigationCameraFollowing: true,
      navigationRerouting: false,
      navigationVoiceEnabled: true,
      navigationSimulationActive: false,
      navigationArrived: false,
      currentRouteStepIndex: 0,
      gpsAccuracyMeters: null,
      userLocation: null,

      // Actions
      setRouteSnapshot: (_snapshot) => set({ routeSnapshot: _snapshot }),
      setRouteOptions: (_options) => set({ routeOptions: _options }),
      setRouteLoading: (_loading) => set({ routeLoading: _loading }),
      setRouteError: (_error) => set({ routeError: _error }),
      setTrafficInsight: (_insight) => set({ trafficInsight: _insight }),

      setNavigationActive: (_active) => set({ navigationActive: _active, navigationMode: _active ? 'active' : 'idle' }),
      setNavigationMode: (_mode) => set({ navigationMode: _mode }),
      setNavigationGpsStatus: (_status) => set({ navigationGpsStatus: _status }),
      setNavigationBearing: (_bearing) => set({ navigationBearing: _bearing }),
      setNavigationSpeedKmh: (_speed) => set({ navigationSpeedKmh: _speed }),
      setNavigationCameraFollowing: (_following) => set({ navigationCameraFollowing: _following }),
      setNavigationRerouting: (_rerouting) => set({ navigationRerouting: _rerouting }),
      setNavigationVoiceEnabled: (_enabled) => set({ navigationVoiceEnabled: _enabled }),
      setNavigationSimulationActive: (_active) => set({ navigationSimulationActive: _active }),
      setNavigationArrived: (_arrived) => set({ navigationArrived: _arrived, navigationMode: _arrived ? 'arrived' : 'active' }),
      setCurrentRouteStepIndex: (_index) => set({ currentRouteStepIndex: _index }),
      setGpsAccuracyMeters: (_meters) => set({ gpsAccuracyMeters: _meters }),
      setUserLocation: (_location) => set({ userLocation: _location }),

      resetNavigation: () =>
        set({
          routeSnapshot: null,
          routeOptions: [],
          routeLoading: false,
          routeError: null,
          trafficInsight: null,
          navigationActive: false,
          navigationMode: 'idle',
          navigationGpsStatus: 'idle',
          navigationBearing: null,
          navigationSpeedKmh: null,
          navigationCameraFollowing: true,
          navigationRerouting: false,
          navigationVoiceEnabled: true,
          navigationSimulationActive: false,
          navigationArrived: false,
          currentRouteStepIndex: 0,
          gpsAccuracyMeters: null,
          userLocation: null,
        }),
    }),
    {
      name: 'aegis.navigation.v1',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        navigationVoiceEnabled: state.navigationVoiceEnabled,
        navigationCameraFollowing: state.navigationCameraFollowing,
      }),
    }
  )
);