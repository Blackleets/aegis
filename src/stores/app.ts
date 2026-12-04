import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { openDB } from 'idb';

export interface AppState {
  // UI
  sidebarOpen: boolean;
  activePanel: string | null;
  theme: 'light' | 'dark' | 'system';
  language: string;
  
  // Map
  mapProjection: 'mercator' | 'globe';
  mapCenter: [number, number];
  mapZoom: number;
  mapBearing: number;
  mapPitch: number;
  
  // User
  user: { id: string; name: string; color: string } | null;
  
  // Offline
  isOnline: boolean;
  pendingMutations: number;
  
  // Actions
  setSidebarOpen: (open: boolean) => void;
  setActivePanel: (panel: string | null) => void;
  setTheme: (theme: 'light' | 'dark' | 'system') => void;
  setLanguage: (lang: string) => void;
  setMapViewport: (viewport: Partial<Pick<AppState, 'mapCenter' | 'mapZoom' | 'mapBearing' | 'mapPitch'>>) => void;
  setProjection: (proj: 'mercator' | 'globe') => void;
  setUser: (user: AppState['user']) => void;
  setOnline: (online: boolean) => void;
  incrementPending: () => void;
  decrementPending: () => void;
}

const IDB_STORAGE = {
  getItem: async (name: string) => {
    const db = await openDB('aegis-zustand', 1, {
      upgrade: function(db) { db.createObjectStore('state'); }
    });
    const entry = await db.get('state', name);
    return entry?.value ?? null;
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

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      sidebarOpen: true,
      activePanel: null,
      theme: 'system',
      language: 'es',
      mapProjection: 'mercator',
      mapCenter: [-3.7038, 40.4168], // Madrid default
      mapZoom: 10,
      mapBearing: 0,
      mapPitch: 0,
      user: null,
      isOnline: typeof navigator !== 'undefined' ? navigator.onLine : true,
      pendingMutations: 0,
      
      setSidebarOpen: (open) => set({ sidebarOpen: open }),
      setActivePanel: (panel) => set({ activePanel: panel }),
      setTheme: (theme) => set({ theme }),
      setLanguage: (lang) => set({ language: lang }),
      setMapViewport: (viewport) => set(state => ({ ...state, ...viewport })),
      setProjection: (proj) => set({ mapProjection: proj }),
      setUser: (user) => set({ user }),
      setOnline: (online) => set({ isOnline: online }),
      incrementPending: () => set(state => ({ pendingMutations: state.pendingMutations + 1 })),
      decrementPending: () => set(state => ({ pendingMutations: Math.max(0, state.pendingMutations - 1) })),
    }),
    {
      name: 'aegis-app-state',
      storage: createJSONStorage(() => IDB_STORAGE),
      partialize: (state) => ({
        theme: state.theme,
        language: state.language,
        mapProjection: state.mapProjection,
        mapCenter: state.mapCenter,
        mapZoom: state.mapZoom,
      }),
    }
  )
);

// Selectors for performance
export const useMapViewport = () => useAppStore(s => ({
  center: s.mapCenter,
  zoom: s.mapZoom,
  bearing: s.mapBearing,
  pitch: s.mapPitch,
  projection: s.mapProjection,
}));

export const useOnlineStatus = () => useAppStore(s => s.isOnline);