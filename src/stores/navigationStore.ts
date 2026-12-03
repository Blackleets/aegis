'use client';

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { RouteSnapshot, RouteOption, RouteStep, BoundingBox, Coordinate, FlyToLocation, MapView } from '@/lib/routing-shell';
import type { TrafficInsight } from '@/app/page';

export type NavigationMode = 'idle' | 'active' | 'simulation' | 'arrived';
export type NavigationGpsStatus = 'idle' | 'acquiring' | 'live' | 'degraded' | 'denied' | 'unavailable';

interface NavigationState {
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

  // Route alert preferences
  routeAlertPreferences: {
    voice: boolean;
    haptic: boolean;
    visual: boolean;
    localMonitoring: boolean;
    incidentRadiusKm: number;
    weatherSeverity: 'all' | 'moderate+' | 'severe';
    trafficThreshold: 'any' | 'moderate+' | 'heavy';
    earthquakeMinMag: number;
    fireMinConfidence: number;
    criticalOnly: boolean;
  };

  // Actions
  setRouteSnapshot: (snapshot: RouteSnapshot | null) => void;
  setRouteOptions: (options: RouteOption[]) => void;
  setRouteLoading: (loading: boolean) => void;
  setRouteError: (error: string | null) => void;
  setTrafficInsight: (insight: TrafficInsight | null) => void;

  setNavigationActive: (active: boolean) => void;
  setNavigationMode: (mode: NavigationMode) => void;
  setNavigationGpsStatus: (status: NavigationGpsStatus) => void;
  setNavigationBearing: (bearing: number | null) => void;
  setNavigationSpeedKmh: (speed: number | null) => void;
  setNavigationCameraFollowing: (following: boolean) => void;
  setNavigationRerouting: (rerouting: boolean) => void;
  setNavigationVoiceEnabled: (enabled: boolean) => void;
  setNavigationSimulationActive: (active: boolean) => void;
  setNavigationArrived: (arrived: boolean) => void;
  setCurrentRouteStepIndex: (index: number) => void;
  setGpsAccuracyMeters: (meters: number | null) => void;
  setUserLocation: (location: Coordinate | null) => void;

  setRouteAlertPreferences: (prefs: Partial<NavigationState['routeAlertPreferences']>) => void;

  // Reset
  resetNavigation: () => void;
}

const DEFAULT_ROUTE_ALERT_PREFS = {
  voice: true,
  haptic: true,
  visual: true,
  localMonitoring: true,
  incidentRadiusKm: 50,
  weatherSeverity: 'moderate+' as const,
  trafficThreshold: 'moderate+' as const,
  earthquakeMinMag: 4.5,
  fireMinConfidence: 50,
  criticalOnly: false,
};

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

      routeAlertPreferences: DEFAULT_ROUTE_ALERT_PREFS,

      // Actions
      setRouteSnapshot: (snapshot) => set({ routeSnapshot: snapshot }),
      setRouteOptions: (options) => set({ routeOptions: options }),
      setRouteLoading: (loading) => set({ routeLoading: loading }),
      setRouteError: (error) => set({ routeError: error }),
      setTrafficInsight: (insight) => set({ trafficInsight: insight }),

      setNavigationActive: (active) => set({ navigationActive: active, navigationMode: active ? 'active' : 'idle' }),
      setNavigationMode: (mode) => set({ navigationMode: mode }),
      setNavigationGpsStatus: (status) => set({ navigationGpsStatus: status }),
      setNavigationBearing: (bearing) => set({ navigationBearing: bearing }),
      setNavigationSpeedKmh: (speed) => set({ navigationSpeedKmh: speed }),
      setNavigationCameraFollowing: (following) => set({ navigationCameraFollowing: following }),
      setNavigationRerouting: (rerouting) => set({ navigationRerouting: rerouting }),
      setNavigationVoiceEnabled: (enabled) => set({ navigationVoiceEnabled: enabled }),
      setNavigationSimulationActive: (active) => set({ navigationSimulationActive: active }),
      setNavigationArrived: (arrived) => set({ navigationArrived: arrived, navigationMode: arrived ? 'arrived' : 'active' }),
      setCurrentRouteStepIndex: (index) => set({ currentRouteStepIndex: index }),
      setGpsAccuracyMeters: (meters) => set({ gpsAccuracyMeters: meters }),
      setUserLocation: (location) => set({ userLocation: location }),

      setRouteAlertPreferences: (prefs) =>
        set((state) => ({
          routeAlertPreferences: { ...state.routeAlertPreferences, ...prefs },
        })),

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
        routeAlertPreferences: state.routeAlertPreferences,
        navigationVoiceEnabled: state.navigationVoiceEnabled,
        navigationCameraFollowing: state.navigationCameraFollowing,
      }),
    }
  )
);