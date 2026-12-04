'use client';

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { Locale } from '@/lib/i18n';
import type { AppearancePreferences } from '@/lib/appearance-preferences';
import type { RouteAlertPreferences } from '@/lib/route-alert-preferences';
import { DEFAULT_APPEARANCE_PREFERENCES } from '@/lib/appearance-preferences';
import { DEFAULT_ROUTE_ALERT_PREFERENCES } from '@/lib/route-alert-preferences';

export type MobilePanel = 'layers' | 'markets' | 'intel' | 'alerts' | 'search' | 'recon' | null;
export type MobileNavGlyph = 'layers' | 'markets' | 'intel' | 'recon' | 'vector';
export type LeftRailFocus = 'markets' | 'flow' | 'intel';
export type RightRailFocus = 'alerts' | 'recon';

export interface UIState {
  // Panels visibility
  showLayers: boolean;
  setShowLayers: (_show: boolean) => void;
  showMarkets: boolean;
  setShowMarkets: (_show: boolean) => void;
  showScmPanel: boolean;
  setShowScmPanel: (_show: boolean) => void;
  showIntel: boolean;
  setShowIntel: (_show: boolean) => void;
  showAlerts: boolean;
  setShowAlerts: (_show: boolean) => void;
  showMobileCommandDrawer: boolean;
  setShowMobileCommandDrawer: (_show: boolean) => void;

  // Mobile panel
  mobilePanel: MobilePanel;
  setMobilePanel: (_panel: MobilePanel) => void;
  mobileModeDockCollapsed: boolean;
  setMobileModeDockCollapsed: (_collapsed: boolean) => void;

  // Desktop rails
  leftRailFocus: LeftRailFocus;
  setLeftRailFocus: (_focus: LeftRailFocus) => void;
  rightRailFocus: RightRailFocus;
  setRightRailFocus: (_focus: RightRailFocus) => void;

  // Vector dock
  vectorDockOpen: boolean;
  setVectorDockOpen: (_open: boolean) => void;

  // Splash screen
  showSplash: boolean;
  setShowSplash: (_show: boolean) => void;

  // Locale
  locale: Locale;
  setLocale: (_locale: Locale) => void;

  // Appearance
  appearancePreferences: AppearancePreferences;
  setAppearancePreferences: (_prefs: AppearancePreferences) => void;

  // Route alert preferences (UI copy, synced with navigation store)
  routeAlertPreferences: RouteAlertPreferences;
  setRouteAlertPreferences: (_prefs: RouteAlertPreferences) => void;

  // Ambient motion
  ambientMotionEnabled: boolean;
  setAmbientMotionEnabled: (_enabled: boolean) => void;

  // Voice search
  voiceSearchRequestToken: number;
  incrementVoiceSearchToken: () => void;

  // Mouse coords display
  mouseCoords: { lat: number; lng: number } | null;
  setMouseCoords: (_coords: { lat: number; lng: number } | null) => void;
  locationLabel: string;
  setLocationLabel: (_label: string) => void;

  // Online count (presence)
  onlineCount: number;
  setOnlineCount: (_count: number) => void;
  presenceStatus: 'connecting' | 'connected' | 'disconnected';
  setPresenceStatus: (_status: UIState['presenceStatus']) => void;
}

// Use library defaults

export const useUIStore = create<UIState>()(
  persist(
    (set) => ({
      // Panels visibility
      showLayers: true,
      setShowLayers: (_show) => set({ showLayers: _show }),
      showMarkets: true,
      setShowMarkets: (_show) => set({ showMarkets: _show }),
      showScmPanel: true,
      setShowScmPanel: (_show) => set({ showScmPanel: _show }),
      showIntel: true,
      setShowIntel: (_show) => set({ showIntel: _show }),
      showAlerts: true,
      setShowAlerts: (_show) => set({ showAlerts: _show }),
      showMobileCommandDrawer: false,
      setShowMobileCommandDrawer: (_show) => set({ showMobileCommandDrawer: _show }),

      // Mobile panel
      mobilePanel: null,
      setMobilePanel: (_panel) => set({ mobilePanel: _panel }),
      mobileModeDockCollapsed: true,
      setMobileModeDockCollapsed: (_collapsed) => set({ mobileModeDockCollapsed: _collapsed }),

      // Desktop rails
      leftRailFocus: 'markets',
      setLeftRailFocus: (_focus) => set({ leftRailFocus: _focus }),
      rightRailFocus: 'alerts',
      setRightRailFocus: (_focus) => set({ rightRailFocus: _focus }),

      // Vector dock
      vectorDockOpen: false,
      setVectorDockOpen: (_open) => set({ vectorDockOpen: _open }),

      // Splash screen
      showSplash: true,
      setShowSplash: (_show) => set({ showSplash: _show }),

      // Locale
      locale: 'es',
      setLocale: (_locale) => set({ locale: _locale }),

      // Appearance
      appearancePreferences: DEFAULT_APPEARANCE_PREFERENCES,
      setAppearancePreferences: (_prefs) => set({ appearancePreferences: _prefs }),

      // Route alert preferences (UI copy)
      routeAlertPreferences: DEFAULT_ROUTE_ALERT_PREFERENCES,
      setRouteAlertPreferences: (_prefs) => set({ routeAlertPreferences: _prefs }),

      // Ambient motion
      ambientMotionEnabled: false,
      setAmbientMotionEnabled: (_enabled) => set({ ambientMotionEnabled: _enabled }),

      // Voice search
      voiceSearchRequestToken: 0,
      incrementVoiceSearchToken: () => set((state) => ({ voiceSearchRequestToken: state.voiceSearchRequestToken + 1 })),

      // Mouse coords display
      mouseCoords: null,
      setMouseCoords: (_coords) => set({ mouseCoords: _coords }),
      locationLabel: '',
      setLocationLabel: (_label) => set({ locationLabel: _label }),

      // Online count (presence)
      onlineCount: 0,
      setOnlineCount: (_count) => set({ onlineCount: _count }),
      presenceStatus: 'connecting',
      setPresenceStatus: (_status) => set({ presenceStatus: _status }),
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