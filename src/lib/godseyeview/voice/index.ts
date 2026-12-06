/**
 * @module lib/godseyeview/voice
 * @description Voice AI integration extracted from gods-eye-view
 */

export * from './panel';
export * from './preferences';
export * from './inactivity';
export * from './actionObserver';
export * from './nativeActivity';
export * from './realtime';
export * from './protocol';

import { createVoicePanelHost } from './panel';
import { createVoicePreferences } from './preferences';

export { createVoicePanelHost, createVoicePreferences };

/**
 * Voice panel host factory for AEGIS
 */
export function createAegisVoicePanel(config: {
  storage: Storage;
  onRunAction: (action: string, args: Record<string, unknown>) => Promise<void>;
  clock?: { now: () => number };
  readCockpitState?: () => { active: boolean };
}) {
  return createVoicePanelHost({
    storage: config.storage,
    clock: config.clock,
    readCockpitState: config.readCockpitState,
  });
}

/**
 * Voice preferences for AEGIS
 */
export function createAegisVoicePreferences(storage: Storage) {
  return createVoicePreferences({ storage });
}

export default {
  createVoicePanelHost,
  createVoicePreferences,
  createAegisVoicePanel,
  createAegisVoicePreferences,
};
