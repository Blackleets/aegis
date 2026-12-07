import vm from 'node:vm';
import { describe, expect, it, vi } from 'vitest';
import { MOBILE_NOTIFICATION_GUARD_SCRIPT } from '../src/lib/notification-compatibility';

type SafeUtterance = { text: string; rate: number; pitch: number; volume: number; lang: string; onstart: null; onend: null; onerror: null; onpause: null; onresume: null; onmark: null; onboundary: null };

interface GuardedWindow {
  speechSynthesis: {
    speak: (_utterance: SafeUtterance) => void;
    cancel: () => void;
  };
  SpeechSynthesisUtterance: { new (_text: string): SafeUtterance; prototype: SafeUtterance };
}

function runGuard({
  speak,
  cancel,
  construct,
}: {
  speak: (_utterance: SafeUtterance) => void;
  cancel: () => void;
  construct: (_text: string) => object;
}): GuardedWindow {
  const speechSynthesis = { speak, cancel };
  function NativeUtterance(this: object, text: string) {
    return construct(text);
  }

  const windowObject = {
    speechSynthesis,
    SpeechSynthesisUtterance: NativeUtterance,
  };
  const context = vm.createContext({
    window: windowObject,
    navigator: {
      userAgent: 'Mozilla/5.0 (Linux; Android 16; Mobile)',
      userAgentData: { mobile: true },
    },
  });

  vm.runInContext(MOBILE_NOTIFICATION_GUARD_SCRIPT, context);
  return windowObject as unknown as GuardedWindow;
}

describe('speech synthesis compatibility guard', () => {
  it('contains speak and cancel failures', () => {
    const guarded = runGuard({
      speak: () => { throw new Error('speak blocked'); },
      cancel: () => { throw new Error('cancel blocked'); },
      construct: (_text) => ({ text }),
    });

    expect(() => guarded.speechSynthesis.cancel()).not.toThrow();
    expect(() => guarded.speechSynthesis.speak({ text: '', rate: 1, pitch: 1, volume: 1, lang: '', onstart: null, onend: null, onerror: null, onpause: null, onresume: null, onmark: null, onboundary: null })).not.toThrow();
  });

  it('preserves working speech behavior', () => {
    const speak = vi.fn();
    const cancel = vi.fn();
    const guarded = runGuard({
      speak,
      cancel,
      construct: (_text) => ({ text }),
    });
    const utterance = new guarded.SpeechSynthesisUtterance('Gira a la derecha');

    guarded.speechSynthesis.cancel();
    guarded.speechSynthesis.speak(utterance);

    expect(cancel).toHaveBeenCalledOnce();
    expect(speak).toHaveBeenCalledWith(utterance);
  });

  it('returns a safe utterance when the native constructor fails', () => {
    const guarded = runGuard({
      speak: () => undefined,
      cancel: () => undefined,
      construct: () => { throw new TypeError('Illegal constructor'); },
    });

    expect(() => new guarded.SpeechSynthesisUtterance('Continúa recto')).not.toThrow();
    const utterance = new guarded.SpeechSynthesisUtterance('Continúa recto');
    expect(utterance.text).toBe('Continúa recto');
    expect(utterance.rate).toBe(1);
  });
});
