'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { ChevronRight, Map, Menu, Mic, Navigation, RotateCw, Search, Satellite, X } from 'lucide-react';
import { useEffect, useState, type ComponentType, type ReactNode } from 'react';

type MobilePanel = 'layers' | 'markets' | 'intel' | 'alerts' | 'search' | 'recon';
type MobileNavGlyphProps = { className?: string };

type MobileTab = {
  id: MobilePanel;
  icon: ComponentType<MobileNavGlyphProps>;
  label: string;
  accent?: boolean;
};

type MobileCommandDrawerProps = {
  mobileNavTabs: MobileTab[];
  mobilePanel: MobilePanel | null;
  onTogglePanel: (_panel: MobilePanel) => void;
  onOpenVoiceSearch: () => void;
  layersContent: ReactNode;
  marketsContent: ReactNode;
  intelContent: ReactNode;
  alertsContent: ReactNode;
  searchContent: ReactNode;
  reconContent: ReactNode;
  headerSummary: ReactNode;
  isGlobeView: boolean;
  isSatelliteView: boolean;
  onToggleProjection: () => void;
  onToggleMapStyle: () => void;
  ambientMotionEnabled: boolean;
  onToggleAmbientMotion: () => void;
  onlineCount: number | null;
  presenceStatus: 'connecting' | 'live' | 'unavailable';
  /** Live World Pulse critical-alert count. Null hides the badge — never a guessed number. */
  alertBadgeCount?: number | null;
};

function formatBadgeCount(count: number) {
  return count > 99 ? '99+' : String(count);
}

export default function MobileCommandDrawer({
  mobileNavTabs,
  mobilePanel,
  onTogglePanel,
  onOpenVoiceSearch,
  layersContent,
  marketsContent,
  intelContent,
  alertsContent,
  searchContent,
  reconContent,
  headerSummary,
  isGlobeView,
  isSatelliteView,
  onToggleProjection,
  onToggleMapStyle,
  ambientMotionEnabled,
  onToggleAmbientMotion,
  onlineCount,
  presenceStatus,
  alertBadgeCount = null,
}: MobileCommandDrawerProps) {
  const showAlertBadge = typeof alertBadgeCount === 'number' && alertBadgeCount > 0;
  const alertBadgeDescription = showAlertBadge
    ? `${alertBadgeCount} ${alertBadgeCount === 1 ? 'alerta crítica' : 'alertas críticas'} en vivo (World Pulse)`
    : undefined;
  const [menuOpen, setMenuOpen] = useState(false);
  const activeTab = mobileNavTabs.find((tab) => tab.id === mobilePanel) ?? null;
  const isSearchPanel = mobilePanel === 'search';
  const isReconPanel = mobilePanel === 'recon';

  const openPanel = (panel: MobilePanel) => {
    setMenuOpen(false);
    onTogglePanel(panel);
  };

  useEffect(() => {
    if (!menuOpen) return;

    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };

    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [menuOpen]);

  return (
    <>
      {!mobilePanel && (
        <>
          {menuOpen && (
            <button
              type="button"
              className="fixed inset-0 z-[391] cursor-default bg-black/20"
              onClick={() => setMenuOpen(false)}
              aria-label="Cerrar menú AEGIS"
            />
          )}
          <div className="fixed left-4 top-[max(1rem,env(safe-area-inset-top))] z-[392]">
            <button
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
              className={`relative grid h-11 w-11 place-items-center rounded-[15px] border shadow-[0_12px_32px_rgba(0,0,0,0.38)] backdrop-blur-xl transition-all ${menuOpen ? 'border-cyan-200/40 bg-cyan-300 text-[#031019]' : 'border-white/15 bg-[rgba(5,15,25,0.91)] text-white'}`}
              aria-label={menuOpen ? 'Cerrar menú AEGIS' : 'Abrir menú AEGIS'}
              aria-expanded={menuOpen}
              aria-controls="aegis-mobile-command-menu"
              aria-describedby={showAlertBadge ? 'aegis-mobile-alert-badge' : undefined}
            >
              {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              {showAlertBadge && !menuOpen && (
                <span
                  className="pointer-events-none absolute -right-1.5 -top-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full border border-[rgba(5,15,25,0.95)] bg-rose-400 px-1 text-[9px] font-bold leading-none text-[#1a0508] tabular-nums shadow-[0_2px_8px_rgba(0,0,0,0.35)]"
                  aria-hidden="true"
                  data-testid="mobile-alert-badge"
                >
                  {formatBadgeCount(alertBadgeCount)}
                </span>
              )}
            </button>
            {showAlertBadge && (
              <span id="aegis-mobile-alert-badge" className="sr-only">{alertBadgeDescription}</span>
            )}

            <AnimatePresence>
              {menuOpen && (
                <motion.div
                  id="aegis-mobile-command-menu"
                  initial={{ opacity: 0, y: -8, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6, scale: 0.97 }}
                  className="mt-3 w-[min(19rem,calc(100vw-2rem))] overflow-hidden rounded-[26px] border border-white/12 bg-[rgba(4,13,22,0.96)] shadow-[0_24px_64px_rgba(0,0,0,0.52)] backdrop-blur-2xl"
                >
                  <div className="border-b border-white/8 px-4 py-3.5">
                    <div className="flex items-center gap-2 text-[8px] font-mono uppercase tracking-[0.25em] text-cyan-200">
                      <span className="h-2 w-2 rounded-full bg-emerald-300 shadow-[0_0_10px_rgba(110,231,183,0.8)]" />
                      AEGIS en vivo
                    </div>
                    <div className="mt-1.5 flex items-end justify-between gap-3">
                      <div className="text-[14px] font-semibold text-white">Centro de control</div>
                      {presenceStatus === 'live' && onlineCount !== null && (
                        <div className="rounded-full border border-emerald-300/18 bg-emerald-300/[0.07] px-2.5 py-1 text-[8px] font-mono text-emerald-100">
                          <span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-emerald-300 shadow-[0_0_8px_rgba(110,231,183,0.85)]" />
                          {onlineCount} {onlineCount === 1 ? 'en línea' : 'en línea'}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 p-3">
                    {mobileNavTabs.filter((tab) => tab.id !== 'search').map((tab) => (
                      <button key={tab.id} type="button" onClick={() => openPanel(tab.id)} className="flex min-h-[58px] items-center gap-3 rounded-2xl border border-white/9 bg-white/[0.035] px-3 text-left transition-colors active:bg-white/[0.1]">
                        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white/[0.055]">
                          <tab.icon className={`h-4 w-4 ${tab.accent ? 'text-cyan-300' : 'text-white/70'}`} />
                        </span>
                        <span className="text-[9px] font-mono uppercase tracking-[0.13em] text-white/85">{tab.label}</span>
                        {tab.id === 'alerts' && showAlertBadge && (
                          <span className="ml-auto rounded-full bg-rose-400/15 px-1.5 py-0.5 text-[9px] font-semibold leading-none text-rose-200 tabular-nums" aria-label={alertBadgeDescription}>
                            {formatBadgeCount(alertBadgeCount)}
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="fixed right-4 top-[max(1rem,env(safe-area-inset-top))] z-[391] flex items-center gap-1.5 rounded-[18px] border border-white/10 bg-[rgba(4,13,22,0.72)] p-1 shadow-[0_10px_28px_rgba(0,0,0,0.28)] backdrop-blur-xl">
            <button
              type="button"
              onClick={onToggleProjection}
              className="grid h-10 w-10 place-items-center rounded-[14px] border border-transparent bg-transparent text-cyan-100 shadow-[0_12px_30px_rgba(0,0,0,0.36)] backdrop-blur-xl"
              aria-label={isGlobeView ? 'Cambiar a mapa 2D' : 'Cambiar a globo 3D'}
              aria-pressed={!isGlobeView}
              data-view={isGlobeView ? 'globe' : 'map'}
              title={isGlobeView ? 'Globo 3D activo' : 'Mapa 2D activo'}
            >
              {isGlobeView ? <Navigation className="h-5 w-5 fill-cyan-200/20" /> : <Map className="h-5 w-5" />}
            </button>
            <button
              type="button"
              onClick={onToggleMapStyle}
              className="grid h-10 w-10 place-items-center rounded-[14px] border border-transparent bg-transparent text-emerald-200 shadow-[0_12px_30px_rgba(0,0,0,0.36)] backdrop-blur-xl"
              aria-label={isSatelliteView ? 'Cambiar a mapa nocturno' : 'Activar vista satélite'}
              aria-pressed={isSatelliteView}
              data-style={isSatelliteView ? 'satellite' : 'dark'}
              title={isSatelliteView ? 'Vista satélite activa' : 'Mapa nocturno activo'}
            >
              <Satellite className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={onToggleAmbientMotion}
              className={`grid h-10 w-10 place-items-center rounded-[14px] border transition-colors ${
                ambientMotionEnabled
                  ? 'border-cyan-200/20 bg-cyan-300/10 text-cyan-100'
                  : 'border-transparent bg-transparent text-white/35'
              }`}
              aria-label={ambientMotionEnabled ? 'Pausar rotación ambiental' : 'Activar rotación ambiental'}
              aria-pressed={ambientMotionEnabled}
              title={ambientMotionEnabled ? 'Rotación ambiental activa' : 'Rotación ambiental pausada'}
            >
              <RotateCw className="h-[18px] w-[18px]" />
            </button>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            className="maps-where-to fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-4 right-4 z-[390] flex min-h-[64px] items-center rounded-[26px] border border-white/12 bg-[linear-gradient(135deg,rgba(5,18,29,0.94),rgba(4,12,20,0.9))] p-1.5 shadow-[0_16px_40px_rgba(0,0,0,0.45)] backdrop-blur-xl"
          >
            <button type="button" onClick={() => openPanel('search')} className="flex min-w-0 flex-1 items-center gap-3 rounded-[20px] px-2.5 py-1.5 text-left active:bg-white/[0.04]" aria-label="Escribir o buscar destino">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-white/[0.07] text-white">
                <Search className="h-5 w-5" strokeWidth={2.35} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[16px] font-semibold tracking-[-0.01em] text-white">¿A dónde vas?</span>
                <span className="mt-0.5 flex items-center gap-2 text-[11px] text-white/48">
                  <span className="relative inline-flex h-3.5 w-3.5 items-center justify-center">
                    <span className="absolute inset-0 rounded-full bg-sky-400/35 animate-ping opacity-50" />
                    <span className="relative h-2.5 w-2.5 rounded-full border border-white bg-sky-500 shadow-[0_0_0_2px_rgba(56,189,248,0.35)]" />
                  </span>
                  Ruta desde tu ubicación
                </span>
              </span>
              <ChevronRight className="h-5 w-5 text-white/30" strokeWidth={2.2} />
            </button>
            <span className="h-9 w-px shrink-0 bg-white/10" aria-hidden="true" />
            <button
              type="button"
              onClick={onOpenVoiceSearch}
              className="ml-1 grid h-12 w-12 shrink-0 place-items-center rounded-[18px] bg-sky-500 text-white shadow-[0_8px_22px_rgba(14,165,233,0.35)] transition-transform active:scale-95"
              aria-label="Decir destino por voz"
              title="Buscar destino por voz"
            >
              <Mic className="h-5 w-5" strokeWidth={2.3} />
            </button>
          </motion.div>
        </>
      )}

      <div aria-hidden={!mobilePanel}>
        <AnimatePresence>
          {mobilePanel && (
            <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 32, stiffness: 320 }}
            className="fixed inset-x-0 bottom-0 z-[400] overflow-y-auto rounded-t-[30px] border-t border-cyan-200/15 bg-[linear-gradient(180deg,rgba(6,17,27,0.98),rgba(3,10,17,0.99))] shadow-[0_-22px_64px_rgba(0,0,0,0.52)] backdrop-blur-2xl styled-scrollbar"
            style={{ maxHeight: isSearchPanel ? 'min(58vh, calc(100dvh - 170px))' : 'min(68vh, calc(100dvh - 110px))', paddingBottom: 'max(14px, env(safe-area-inset-bottom))' }}
            >
            <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-white/26" />
            <div className={`px-3 pb-3 ${isSearchPanel ? 'pt-2' : ''}`}>
              {isSearchPanel ? (
                <div className="sticky top-0 z-10 -mx-3 mb-3 flex items-center justify-between border-b border-white/8 bg-[rgba(6,17,27,0.96)] px-4 py-2.5 backdrop-blur-2xl">
                  <div>
                    <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-sky-300">
                      <Navigation className="h-4 w-4" strokeWidth={2.3} />
                      AEGIS GPS
                    </div>
                    <div className="mt-1 text-[18px] font-semibold tracking-[-0.02em] text-white">Destino y ruta</div>
                  </div>
                  <button type="button" onClick={() => onTogglePanel('search')} className="grid h-10 w-10 place-items-center rounded-full border border-white/10 bg-white/[0.05] text-white/70 active:bg-white/10" aria-label="Cerrar navegación">
                    <X className="h-4 w-4" strokeWidth={2.3} />
                  </button>
                </div>
              ) : isReconPanel ? (
                <div className="sticky top-0 z-10 -mx-3 mb-2 flex items-center justify-between border-b border-white/8 bg-[rgba(6,17,27,0.96)] px-4 py-2 backdrop-blur-2xl">
                  <div>
                    <div className="flex items-center gap-2 text-[8px] font-mono uppercase tracking-[0.22em] text-cyan-200">
                      <Satellite className="h-3.5 w-3.5" />
                      AEGIS RECON
                    </div>
                    <div className="mt-0.5 text-[11px] font-semibold text-white">Inteligencia de fuentes públicas</div>
                  </div>
                  <button type="button" onClick={() => onTogglePanel('recon')} className="grid h-9 w-9 place-items-center rounded-full border border-white/10 bg-white/[0.035] text-white/65" aria-label="Cerrar reconocimiento">
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ) : headerSummary}
              {mobilePanel === 'layers' && layersContent}
              {mobilePanel === 'markets' && marketsContent}
              {mobilePanel === 'intel' && intelContent}
              {mobilePanel === 'alerts' && alertsContent}
              {mobilePanel === 'search' && searchContent}
              {mobilePanel === 'recon' && reconContent}
              {!isSearchPanel && activeTab && <span className="sr-only">{activeTab.label}</span>}
            </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </>
  );
}
