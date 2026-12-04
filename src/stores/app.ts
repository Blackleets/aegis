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
  setSidebarOpen: (_open: boolean) => void;
  setActivePanel: (_panel: string | null) => void;
  setTheme: (_theme: 'light' | 'dark' | 'system') => void;
  setLanguage: (_lang: string) => void;
  setMapViewport: (_viewport: Partial<Pick<AppState, 'mapCenter' | 'mapZoom' | 'mapBearing' | 'mapPitch'>>) => void;
  setProjection: (_proj: 'mercator' | 'globe') => void;
  setUser: (_user: AppState['user']) => void;
  setOnline: (_online: boolean) => void;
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
      
      setSidebarOpen: (_open) => set({ sidebarOpen: _open }),
      setActivePanel: (_panel) => set({ activePanel: _panel }),
      setTheme: (_theme) => set({ theme: _theme }),
      setLanguage: (_lang) => set({ language: _lang }),
      setMapViewport: (_viewport) => set(state => ({ ...state, ..._viewport })),
      setProjection: (_proj) => set({ mapProjection: _proj }),
      setUser: (_user) => set({ user: _user }),
      setOnline: (_online) => set({ isOnline: _online }),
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