import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { openDB } from 'idb';

interface RouteManeuver {
  type: string;
  instruction: string;
  modifier?: string;
  length: number;
  time: number;
  lanes?: Array<{
    directions: number;
    active: number;
    valid: number;
  }>;
}

interface Route {
  id: string;
  coordinates: number[][];
  distance: number;
  duration: number;
  mode: string;
  legs: Array<{
    maneuvers: RouteManeuver[];
    distance: number;
    duration: number;
  }>;
  activeRouteId: string;
}

interface NavigationState {
  // Route
  route: Route | null;
  activeManeuver: RouteManeuver | null;
  currentLane: number | null;
  distanceToNext: number;
  timeToNext: number;
  speedKmh: number | null;
  
  // Profile
  profile: 'driving' | 'walking' | 'cycling';
  avoidTolls: boolean;
  avoidHighways: boolean;
  avoidFerries: boolean;
  
  // Navigation status
  isNavigating: boolean;
  navigationStarted: number | null;
  
  // Actions
  setRoute: (route: Route | null) => void;
  clearRoute: () => void;
  setActiveManeuver: (maneuver: RouteManeuver | null) => void;
  setCurrentLane: (lane: number | null) => void;
  setDistanceToNext: (dist: number) => void;
  setTimeToNext: (time: number) => void;
  setSpeed: (speed: number | null) => void;
  setProfile: (profile: NavigationState['profile']) => void;
  toggleAvoid: (type: 'tolls' | 'highways' | 'ferries') => void;
  startNavigation: () => void;
  stopNavigation: () => void;
}

const IDB_STORAGE = {
  getItem: async (name: string) => {
    const db = await openDB('aegis-zustand', 1, {
      upgrade: function(db) { db.createObjectStore('state'); }
    });
    return db.get('state', name);
  },
  setItem: async (name: string, value: string) => {
    const db = await openDB('aegis-zustand', 1);
    await db.put('state', value, name);
  },
  removeItem: async (name: string) => {
    const db = await openDB('aegis-zustand', 1);
    await db.delete('state', name);
  },
};

export const useNavigationStore = create<NavigationState>()(
  persist(
    (set) => ({
      route: null,
      activeManeuver: null,
      currentLane: null,
      distanceToNext: 0,
      timeToNext: 0,
      speedKmh: null,
      profile: 'driving',
      avoidTolls: false,
      avoidHighways: false,
      avoidFerries: false,
      isNavigating: false,
      navigationStarted: null,
      
      setRoute: (route) => set({ route, isNavigating: !!route, navigationStarted: route ? Date.now() : null }),
      clearRoute: () => set({ route: null, activeManeuver: null, currentLane: null, isNavigating: false, navigationStarted: null }),
      setActiveManeuver: (maneuver) => set({ activeManeuver: maneuver }),
      setCurrentLane: (lane) => set({ currentLane: lane }),
      setDistanceToNext: (dist) => set({ distanceToNext: dist }),
      setTimeToNext: (time) => set({ timeToNext: time }),
      setSpeed: (speed) => set({ speedKmh: speed }),
      setProfile: (profile) => set({ profile }),
      toggleAvoid: (type) => set(state => {
        const key = `avoid${type.charAt(0).toUpperCase() + type.slice(1)}` as keyof typeof state;
        return { [key]: !state[key] };
      }),
      startNavigation: () => set({ isNavigating: true, navigationStarted: Date.now() }),
      stopNavigation: () => set({ isNavigating: false, navigationStarted: null }),
    }),
    {
      name: 'aegis-nav-state',
      storage: createJSONStorage(() => IDB_STORAGE),
      partialize: (state) => ({
        profile: state.profile,
        avoidTolls: state.avoidTolls,
        avoidHighways: state.avoidHighways,
        avoidFerries: state.avoidFerries,
      }),
    }
  )
);