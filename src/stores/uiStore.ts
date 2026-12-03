'use client';

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { Locale } from '@/lib/i18n';
import type { AppearancePreferences } from '@/lib/appearance-preferences';
import type { RouteAlertPreferences } from '@/lib/route-alert-preferences';

export type MobilePanel = 'layers' | 'markets' | 'intel' | 'alerts' | 'search' | 'recon' | null;
export type MobileNavGlyph = 'layers' | 'markets' | 'intel' | 'recon' | 'vector';
export type LeftRailFocus = 'markets' | 'flow' | 'intel';
export type RightRailFocus = 'alerts' | 'recon';

interface UIState {
  // Panels visibility
  showLayers: boolean;
  setShowLayers: (show: boolean) => void;
  showMarkets: boolean;
  setShowMarkets: (show: boolean) => void;
  showScmPanel: boolean;
  setShowScmPanel: (show: boolean) => void;
  showIntel: boolean;
  setShowIntel: (show: boolean) => void;
  showAlerts: boolean;
  setShowAlerts: (show: boolean) => void;
  showMobileCommandDrawer: boolean;
  setShowMobileCommandDrawer: (show: boolean) => void;

  // Mobile panel
  mobilePanel: MobilePanel;
  setMobilePanel: (panel: MobilePanel) => void;
  mobileModeDockCollapsed: boolean;
  setMobileModeDockCollapsed: (collapsed: boolean) => void;

  // Desktop rails
  leftRailFocus: LeftRailFocus;
  setLeftRailFocus: (focus: LeftRailFocus) => void;
  rightRailFocus: RightRailFocus;
  setRightRailFocus: (focus: RightRailFocus) => void;

  // Vector dock
  vectorDockOpen: boolean;
  setVectorDockOpen: (open: boolean) => void;

  // Splash screen
  showSplash: boolean;
  setShowSplash: (show: boolean) => void;

  // Locale
  locale: Locale;
  setLocale: (locale: Locale) => void;

  // Appearance
  appearancePreferences: AppearancePreferences;
  setAppearancePreferences: (prefs: AppearancePreferences) => void;

  // Route alert preferences (UI copy, synced with navigation store)
  routeAlertPreferences: RouteAlertPreferences;
  setRouteAlertPreferences: (prefs: RouteAlertPreferences) => void;

  // Ambient motion
  ambientMotionEnabled: boolean;
  setAmbientMotionEnabled: (enabled: boolean) => void;

  // Voice search
  voiceSearchRequestToken: number;
  incrementVoiceSearchToken: () => void;

  // Mouse coords display
  mouseCoords: { lat: number; lng: number } | null;
  setMouseCoords: (coords: { lat: number; lng: number } | null) => void;
  locationLabel: string;
  setLocationLabel: (label: string) => void;

  // Online count (presence)
  onlineCount: number;
  setOnlineCount: (count: number) => void;
  presenceStatus: 'connecting' | 'connected' | 'disconnected';
  setPresenceStatus: (status: UIState['presenceStatus']) => void;
}

const DEFAULT_APPEARANCE: AppearancePreferences = {
  mode: 'system',
  density: 'comfortable',
  accentColor: 'gold',
  motion: 'reduced',
};

export const useUIStore = create<UIState>()(
  persist(
    (set) => ({
      // Panels visibility
      showLayers: true,
      setShowLayers: (show) => set({ showLayers: show }),
      showMarkets: true,
      setShowMarkets: (show) => set({ showMarkets: show }),
      showScmPanel: true,
      setShowScmPanel: (show) => set({ showScmPanel: show }),
      showIntel: true,
      setShowIntel: (show) => set({ showIntel: show }),
      showAlerts: true,
      setShowAlerts: (show) => set({ showAlerts: show }),
      showMobileCommandDrawer: false,
      setShowMobileCommandDrawer: (show) => set({ showMobileCommandDrawer: show }),

      // Mobile panel
      mobilePanel: null,
      setMobilePanel: (panel) => set({ mobilePanel: panel }),
      mobileModeDockCollapsed: true,
      setMobileModeDockCollapsed: (collapsed) => set({ mobileModeDockCollapsed: collapsed }),

      // Desktop rails
      leftRailFocus: 'markets',
      setLeftRailFocus: (focus) => set({ leftRailFocus: focus }),
      rightRailFocus: 'alerts',
      setRightRailFocus: (focus) => set({ rightRailFocus: focus }),

      // Vector dock
      vectorDockOpen: false,
      setVectorDockOpen: (open) => set({ vectorDockOpen: open }),

      // Splash screen
      showSplash: true,
      setShowSplash: (show) => set({ showSplash: show }),

      // Locale
      locale: 'en',
      setLocale: (locale) => set({ locale }),

      // Appearance
      appearancePreferences: DEFAULT_APPEARANCE,
      setAppearancePreferences: (prefs) => set({ appearancePreferences: prefs }),

      // Route alert preferences (UI copy)
      routeAlertPreferences: {
        voice: true,
        haptic: true,
        visual: true,
        localMonitoring: true,
        incidentRadiusKm: 50,
        weatherSeverity: 'moderate+',
        trafficThreshold: 'moderate+',
        earthquakeMinMag: 4.5,
        fireMinConfidence: 50,
        criticalOnly: false,
      },
      setRouteAlertPreferences: (prefs) => set({ routeAlertPreferences: prefs }),

      // Ambient motion
      ambientMotionEnabled: false,
      setAmbientMotionEnabled: (enabled) => set({ ambientMotionEnabled: enabled }),

      // Voice search
      voiceSearchRequestToken: 0,
      incrementVoiceSearchToken: () => set((state) => ({ voiceSearchRequestToken: state.voiceSearchRequestToken + 1 })),

      // Mouse coords display
      mouseCoords: null,
      setMouseCoords: (coords) => set({ mouseCoords: coords }),
      locationLabel: '',
      setLocationLabel: (label) => set({ locationLabel: label }),

      // Online count (presence)
      onlineCount: 0,
      setOnlineCount: (count) => set({ onlineCount: count }),
      presenceStatus: 'connecting',
      setPresenceStatus: (status) => set({ presenceStatus: status }),
    }),
    {
      name: 'aegis.ui.v1',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        showLayers: state.showLayers,
        showMarkets: state.showMarkets,
        showScmPanel: state.showScmPanel,
        showIntel: state.showIntel,
        showAlerts: state.showAlerts,
        leftRailFocus: state.leftRailFocus,
        rightRailFocus: state.rightRailFocus,
        vectorDockOpen: state.vectorDockOpen,
        locale: state.locale,
        appearancePreferences: state.appearancePreferences,
        routeAlertPreferences: state.routeAlertPreferences,
        ambientMotionEnabled: state.ambientMotionEnabled,
      }),
    }
  )
);