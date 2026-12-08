/**
 * @module lib/godseyeview/voice
 * @description Voice AI integration extracted from gods-eye-view
 */

export * from './panel';

import { createVoicePanelHost, createVoicePreferences } from './panel';

export { createVoicePanelHost, createVoicePreferences };

/**
 * Voice panel host factory for AEGIS
 */
export function createAegisVoicePanel(_config: {
  storage: Storage;
  onRunAction: (_action: string, _args: Record<string, unknown>) => Promise<void>;
  clock?: { now: () => number };
  readCockpitState?: () => { active: boolean };
}) {
  return createVoicePanelHost({
    storage: _config.storage,
    clock: _config.clock,
    readCockpitState: _config.readCockpitState,
  });
}

/**
 * Voice preferences for AEGIS
 */
export function createAegisVoicePreferences(storage: Storage) {
  return createVoicePreferences({ storage });
}

export const voiceModule = {
  createVoicePanelHost,
  createVoicePreferences,
  createAegisVoicePanel,
  createAegisVoicePreferences,
};
