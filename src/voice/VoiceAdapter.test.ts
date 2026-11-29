import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { createListener, requestMicAccess, recognitionSupported } from './VoiceAdapter';
import { t, type Lang } from '../i18n';

// Step 22 — mic fix pins. The live mic failed from day one with the
// generic "other" error: processLocally = true + no installed hi-IN
// language pack makes Chrome fail start() with 'language-not-supported',
// which the old code never mapped, never logged, and restarted into
// an 'aborted' loop. These tests pin the fix at the adapter level;
// tests/step22.spec.ts pins the UI (Listen screen + Settings mic check).

type Handler = (e: unknown) => void;

class FakeRec {
  lang = '';
  continuous = false;
  interimResults = false;
  maxAlternatives = 1;
  onresult: Handler | null = null;
  onerror: Handler | null = null;
  onend: (() => void) | null = null;
  starts = 0;
  static instances: FakeRec[] = [];

  constructor() {
    FakeRec.instances.push(this);
  }

  start() {
    this.starts += 1;
  }

  stop() {}

  abort() {}

  fireError(error: string) {
    this.onerror?.({ error });
  }

  fireEnd() {
    this.onend?.();
  }
}

const LANGS: Lang[] = ['en', 'hi', 'hg'];
const MIC_KEYS = [
  'listenAbortedTitle', 'listenAbortedBody', 'listenLangTitle', 'listenLangBody',
  'listenDiag', 'micTestTitle', 'micTestHint', 'micTestRun', 'micTestListening',
  'micTestHeard', 'micTestStop', 'micTestLevel',
] as const;

describe('step 22 mic i18n parity', () => {
  it('every new mic key resolves in all three locales', () => {
    for (const key of MIC_KEYS) {
      for (const lang of LANGS) {
        const v = t(lang, key);
        expect(v, `${key} in ${lang}`).not.toBe(key);
        expect(v.trim().length, `${key} in ${lang}`).toBeGreaterThan(0);
      }
    }
  });
});

describe('step 22 createListener', () => {
  beforeEach(() => {
    FakeRec.instances = [];
    (globalThis as unknown as { window: unknown }).window = {
      SpeechRecognition: FakeRec,
      webkitSpeechRecognition: FakeRec,
    };
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    delete (globalThis as unknown as { window?: unknown }).window;
  });

  function listen() {
    const calls: { kind: string; raw?: string }[] = [];
    const listener = createListener('hi-IN', {
      onFinal: () => undefined,
      onInterim: () => undefined,
      onError: (kind, raw) => calls.push({ kind, raw }),
    });
    return { listener, calls, rec: FakeRec.instances[FakeRec.instances.length - 1] };
  }

  it('never sets processLocally on the recognition object', () => {
    const { rec } = listen();
    expect((rec as unknown as Record<string, unknown>).processLocally).toBeUndefined();
    expect(rec.lang).toBe('hi-IN');
    expect(rec.continuous).toBe(true);
  });

  it('maps language-not-supported to its own kind with the raw code', () => {
    const { listener, calls, rec } = listen();
    listener.start();
    rec.fireError('language-not-supported');
    expect(calls).toEqual([{ kind: 'language-not-supported', raw: 'language-not-supported' }]);
    expect(console.warn).toHaveBeenCalledWith('[rakshio:mic] recognition error:', 'language-not-supported');
  });

  it('maps aborted to its own kind with the raw code', () => {
    const { listener, calls, rec } = listen();
    listener.start();
    rec.fireError('aborted');
    expect(calls).toEqual([{ kind: 'aborted', raw: 'aborted' }]);
  });

  it('maps bad-grammar to other but keeps the raw code for the diagnostic line', () => {
    const { listener, calls, rec } = listen();
    listener.start();
    rec.fireError('bad-grammar');
    expect(calls).toEqual([{ kind: 'other', raw: 'bad-grammar' }]);
  });

  it('maps the old kinds and passes the raw code through', () => {
    const { listener, calls, rec } = listen();
    listener.start();
    rec.fireError('not-allowed');
    rec.fireError('network');
    rec.fireError('audio-capture');
    rec.fireError('no-speech');
    expect(calls).toEqual([
      { kind: 'denied', raw: 'not-allowed' },
      { kind: 'network', raw: 'network' },
      { kind: 'no-mic', raw: 'audio-capture' },
      { kind: 'no-speech', raw: 'no-speech' },
    ]);
  });

  it('does not restart after a terminal error end', () => {
    const { listener, rec } = listen();
    listener.start();
    expect(rec.starts).toBe(1);
    rec.fireError('aborted');
    rec.fireEnd();
    expect(rec.starts).toBe(1);
    rec.fireEnd();
    expect(rec.starts).toBe(1);
  });

  it('does not restart after a language-not-supported end either', () => {
    const { listener, rec } = listen();
    listener.start();
    rec.fireError('language-not-supported');
    rec.fireEnd();
    expect(rec.starts).toBe(1);
  });

  it('still restarts after a no-speech end (silence is not terminal)', () => {
    const { listener, rec } = listen();
    listener.start();
    rec.fireError('no-speech');
    rec.fireEnd();
    expect(rec.starts).toBe(2);
  });

  it('recognitionSupported is true when the constructor exists', () => {
    expect(recognitionSupported()).toBe(true);
  });
});

describe('step 22 requestMicAccess', () => {
  beforeEach(() => {
    (globalThis as unknown as { window: unknown }).window = {
      SpeechRecognition: FakeRec,
      webkitSpeechRecognition: FakeRec,
    };
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    delete (globalThis as unknown as { window?: unknown }).window;
  });

  function stubGetUserMedia(impl: () => Promise<unknown>) {
    vi.stubGlobal('navigator', {
      mediaDevices: { getUserMedia: vi.fn(impl) },
    });
  }

  it('NotAllowedError maps to denied with the raw name', async () => {
    stubGetUserMedia(() => Promise.reject({ name: 'NotAllowedError' }));
    await expect(requestMicAccess()).resolves.toEqual({ ok: false, reason: 'denied', raw: 'NotAllowedError' });
  });

  it('NotFoundError maps to unavailable with the raw name', async () => {
    stubGetUserMedia(() => Promise.reject({ name: 'NotFoundError' }));
    await expect(requestMicAccess()).resolves.toEqual({ ok: false, reason: 'unavailable', raw: 'NotFoundError' });
  });

  it('a granted mic without an AudioContext still resolves ok with a null meter', async () => {
    stubGetUserMedia(() => Promise.resolve({ getTracks: () => [] }));
    await expect(requestMicAccess()).resolves.toEqual({ ok: true, meter: null });
  });
});
