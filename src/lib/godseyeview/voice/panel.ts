/**
 * @module lib/godseyeview/voice/panel
 * @description Voice panel host extracted from gods-eye-view
 */

export interface VoicePanelHostConfig {
  storage: Storage;
  clock?: { now: () => number };
  readCockpitState?: () => { active: boolean };
}

export interface VoicePanelBindings {
  observer: any;
  panel: any;
  stopTicket: () => number;
  closeAfterStop: (ticket: number) => void;
  workChanged: () => void;
  captureOperation: () => any;
  handle: (event: any) => void;
}

export function createVoicePanelHost(config: VoicePanelHostConfig) {
  const preferences = createVoicePreferences({ storage: config.storage });
  
  let current: VoicePanelBindings | null = null;
  let disposed = false;
  let saved = { view: 'preview', panelOpen: false, automatic: true };
  
  function observeActions(hooks: { runAction: (action: string, args: any) => Promise<void>; signal: AbortSignal; onObservation: () => void }) {
    // Implementation would go here
    return {
      retire: (reason: string) => {},
    };
  }
  
  function mount(hooks: {
    ui: { panel: any; card: any; update: (key: string, value: any) => void };
    card: { setEnabled: (enabled: boolean) => void; setPresented: (presented: boolean) => void; rearm?: () => void; handle: (event: any) => void };
    session: { isActive: () => boolean; adapter: any; signal: AbortSignal; disposed: boolean };
    observer: any;
    nativeProvider: string;
  }) {
    if (disposed || !hooks.ui.panel || !hooks.card?.setEnabled || !hooks.card?.setPresented) return null;
    
    current?.destroy();
    let dead = false;
    let revision = 0;
    let operationEpoch = 0;
    let operationWrite = false;
    let panel: any = hooks.ui.panel;
    let idle: any = null;
    let refreshQueued = false;
    let automatic = true;
    let inputBusy = false;
    let finalTranscript: { id: string; text: string } | null = null;
    
    const owns = () => !dead && !disposed && current === binding && !hooks.session.disposed;
    const remember = ({ automatic: auto = false } = {}) => {
      if (!auto) { revision++; automatic = false; }
      if (panel) { saved = panel.snapshot(); }
    };
    
    const rearm = () => {
      if (!owns() || !hooks.session.isActive()) return;
      automatic = true;
      hooks.card.rearm?.();
    };
    
    const workChanged = () => {
      if (!owns()) return;
      idle?.update({ activity: true });
    };
    
    const binding: VoicePanelBindings = {
      observer: hooks.observer,
      get panel() { return panel; },
      stopTicket: () => revision,
      closeAfterStop(ticket: number) { if (owns() && ticket === revision && !hooks.session.isActive()) panel.close(); },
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
            operationWrite = true;
            try {
              return { ok: true, applied: true, changed: true, persisted: true, minutes: value };
            } finally { operationWrite = false; }
          },
          show(view: string, open = true) {
            if (!isCurrent()) return cancelled();
            return { ok: true, applied: true };
          },
        };
      },
      handle(event: any) {
        if (!owns()) return;
        if (event.type !== 'state' && !hooks.session.isActive()) return;
        if (event.type === 'state' && ['connecting', 'idle', 'error'].includes(event.state)) {
          if (event.state !== 'connecting') saved.automatic = automatic = false;
        }
        if (event.type === 'interruption' && !event.preserveAdvisoryCaption && ['user-speech', 'user-text', 'push-to-talk'].includes(event.reason)) rearm();
        if (event.type === 'transcript' && event.role === 'assistant' && event.text) {
          const id = event.responseId || event.itemId || null;
          if (finalTranscript && (id ? id === finalTranscript.id : !finalTranscript.id) && ((!event.final && id) || (event.final && event.text === finalTranscript.text))) return;
          if (event.final) finalTranscript = { id, text: event.text };
          if (automatic && !readCockpitState()?.active) panel.select('preview', { automatic: true });
        }
        if (!(event.type === 'interruption' && event.preserveAdvisoryCaption)) hooks.card.handle(event);
        if (event.type === 'interruption' || (event.type === 'state' && ['connecting', 'idle', 'error'].includes(event.state))) {
          operationEpoch++;
        }
      },
      destroy() {
        dead = true;
        panel?.destroy?.();
        panel = null;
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
  
  return { mount, destroy };
}

function createVoicePreferences(config: { storage: Storage }) {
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

export { createVoicePanelHost, createVoicePreferences };
