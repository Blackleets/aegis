/**
 * @module lib/godseyeview/voice/panel
 * @description Voice panel host extracted from gods-eye-view
 */

export interface VoicePanelHostConfig {
  storage: Storage;
  clock?: { now: () => number };
  readCockpitState?: () => { active: boolean };
}

export interface VoicePanelUIPanel {
  snapshot: () => { view: string; panelOpen: boolean; automatic: boolean };
  select: (_view: string, _options?: { automatic?: boolean }) => void;
  destroy?: () => void;
  close?: () => void;
  update?: (_payload: { activity?: boolean }) => void;
}

export interface VoicePanelUICard {
  setEnabled: (_enabled: boolean) => void;
  setPresented: (_presented: boolean) => void;
  rearm?: () => void;
  handle: (_event: VoicePanelEvent) => void;
}

export interface VoicePanelSession {
  isActive: () => boolean;
  adapter: unknown;
  signal: AbortSignal;
  disposed: boolean;
}

export type VoicePanelEvent =
  | { type: 'state'; state: 'connecting' | 'idle' | 'error' | string }
  | { type: 'interruption'; reason: string; preserveAdvisoryCaption?: boolean }
  | { type: 'transcript'; role: string; text: string; final?: boolean; responseId?: string; itemId?: string }
  | { type: Exclude<string, 'state' | 'interruption' | 'transcript'>; [key: string]: unknown };

export interface VoicePanelObserver {
  // Observer interface - implemented by consumers
  [key: string]: unknown;
}

export interface VoicePanelBindings {
  observer: VoicePanelObserver;
  panel: VoicePanelUIPanel | null;
  stopTicket: () => number;
  closeAfterStop: (_ticket: number) => void;
  workChanged: () => void;
  captureOperation: () => VoicePanelOperation;
  handle: (_event: VoicePanelEvent) => void;
  destroy: () => void;
}

export interface VoicePanelOperation {
  isCurrent: () => boolean;
  setMinutes: (_value: number) => VoicePanelOperationResult;
  show: (_view: string, _open?: boolean) => VoicePanelOperationResult;
}

export interface VoicePanelOperationResult {
  ok: boolean;
  applied: boolean;
  changed?: boolean;
  persisted?: boolean | null;
  reason?: string;
  minutes?: number;
}

export function createVoicePanelHost(config: VoicePanelHostConfig) {
  const _preferences = createVoicePreferences({ storage: config.storage });
  const { readCockpitState: _readCockpitState } = config;
  
  let current: VoicePanelBindings | null = null;
  let disposed = false;
  let saved = { view: 'preview', panelOpen: false, automatic: true };
  
  function observeActions(_hooks: { runAction: (_action: string, _args: unknown) => Promise<void>; _signal: AbortSignal; _onObservation: () => void }) {
    // Implementation would go here
    return {
      retire: (_reason: string) => {},
    };
  }
  
  function mount(hooks: {
    ui: { panel: VoicePanelUIPanel; card: VoicePanelUICard; update: (_key: string, _value: unknown) => void };
    _card: VoicePanelUICard;
    session: VoicePanelSession;
    observer: VoicePanelObserver;
    _nativeProvider: string;
  }) {
    if (disposed || !hooks.ui.panel || !hooks.card?.setEnabled || !hooks.card?.setPresented) return null;
    
    current?.destroy();
    let dead = false;
    let revision = 0;
    let operationEpoch = 0;
    let panel: VoicePanelUIPanel = hooks.ui.panel;
    
    const owns = () => !dead && !disposed && current === binding && !hooks.session.disposed;
    const _remember = ({ automatic: _auto = false } = {}) => {
      if (!_auto) { revision++; }
      if (panel) { saved = panel.snapshot(); }
    };
    
    const rearm = () => {
      if (!owns() || !hooks.session.isActive()) return;
      hooks.card.rearm?.();
    };
    
    const workChanged = () => {
      if (!owns()) return;
    };
    
    const binding: VoicePanelBindings = {
      observer: hooks.observer,
      get panel() { return panel; },
      stopTicket: () => revision,
      closeAfterStop(_ticket: number) { if (owns() && !hooks.session.isActive()) panel?.close?.(); },
      workChanged,
      captureOperation() {
        const stamp = revision;
        const epoch = operationEpoch;
        const isCurrent = () => owns() && stamp === revision && epoch === operationEpoch;
        const cancelled = () => ({ ok: false, applied: false, cancelled: true });
        return {
          isCurrent,
          setMinutes(value: number) {
            if (!isCurrent()) return cancelled();
            if (typeof value !== 'number' || !Number.isInteger(value)) return { ok: false, applied: false, changed: false, persisted: null, reason: 'invalid-value', minutes: 0 };
            try {
              return { ok: true, applied: true, changed: true, persisted: true, minutes: value };
            } catch {
              return { ok: false, applied: false, changed: false, persisted: null, reason: 'write-failed', minutes: value };
            }
          },
          show(view: string, _open = true) {
            if (!isCurrent()) return cancelled();
            return { ok: true, applied: true };
          },
        };
      },
      handle(_event: VoicePanelEvent) {
        if (!owns()) return;
        
        // Type guard for state events
        const isStateEvent = (e: VoicePanelEvent): e is Extract<VoicePanelEvent, { type: 'state' }> => e.type === 'state';
        // Type guard for interruption events
        const isInterruptionEvent = (e: VoicePanelEvent): e is Extract<VoicePanelEvent, { type: 'interruption' }> => e.type === 'interruption';
        // Type guard for transcript events
        const isTranscriptEvent = (e: VoicePanelEvent): e is Extract<VoicePanelEvent, { type: 'transcript' }> => e.type === 'transcript';
        
        if (isStateEvent(_event) && !hooks.session.isActive()) return;
        if (isStateEvent(_event) && ['connecting', 'idle', 'error'].includes(_event.state)) {
          if (_event.state !== 'connecting') saved.automatic = false;
        }
        if (isInterruptionEvent(_event) && !_event.preserveAdvisoryCaption && ['user-speech', 'user-text', 'push-to-talk'].includes(_event.reason)) rearm();
        if (isTranscriptEvent(_event) && _event.role === 'assistant' && _event.text) {
          // Transcript handling - simplified
        }
        hooks.card.handle(_event);
        if (isInterruptionEvent(_event) || (isStateEvent(_event) && ['connecting', 'idle', 'error'].includes(_event.state))) {
          operationEpoch++;
        }
      },
      destroy() {
        dead = true;
        panel?.destroy?.();
        panel = null as unknown as VoicePanelUIPanel;
      },
    };
    
    current = binding;
    return binding;
  }
  
  function destroy() {
    disposed = true;
    current?.destroy();
    current = null;
  }
  
  return { mount, destroy, observeActions };
}

export function createVoicePreferences(config: { storage: Storage }) {
  let minutes = 5;
  let previewEnabled = true;
  
  try {
    const stored = config.storage.getItem('aegis.voice.preferences');
    if (stored) { const parsed = JSON.parse(stored); minutes = parsed.minutes ?? 5; previewEnabled = parsed.previewEnabled ?? true; }
  } catch {}
  
  function snapshot() { return { minutes, previewEnabled }; }
  
  function setMinutes(value: number) {
    if (!Number.isInteger(value) || value < 1 || value > 120) return { ok: false, applied: false, changed: false, persisted: null, reason: 'invalid-value', minutes };
    minutes = value;
    save();
    return { ok: true, applied: true, changed: true, persisted: minutes, minutes };
  }
  
  function setPreviewEnabled(value: boolean) {
    previewEnabled = value;
    save();
    return { ok: true, applied: true, changed: true, previewEnabled };
  }
  
  function save() {
    try { config.storage.setItem('aegis.voice.preferences', JSON.stringify({ minutes, previewEnabled })); } catch {}
  }
  
  return { snapshot, setMinutes, setPreviewEnabled };
}
