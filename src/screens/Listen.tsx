import { useEffect, useRef, useState } from 'react';
import { createListener, recognitionSupported, requestMicAccess, type MicMeter } from '../voice/VoiceAdapter';
import { BackButton, MicIcon } from './shared';
import { useDashboard } from '../state/dashboardStore';
import { t } from '../i18n';

// 1–2 minutes of free speech, no interruption. The listener restarts itself
// on silence (VoiceAdapter); the user stops it when done.
//
// Mic flow (Step 10): permission is requested FIRST via getUserMedia, so a
// denied mic shows exact guidance instead of failing silently inside
// recognition. A live level bar reads the real mic analyser — never a fake
// waveform. "Kuch suna nahi gaya" appears only after 15 seconds of zero
// input (no interim, no final, no audio peak), and listening continues.
export function ListenScreen({
  mode,
  speechLang = 'hi-IN',
  finalText,
  interimText,
  onFinal,
  onInterim,
  onStop,
  onTextSubmit,
  onTextMode,
  onBack,
}: {
  mode: 'voice' | 'text';
  speechLang?: 'hi-IN' | 'en-IN';
  finalText: string;
  interimText: string;
  onFinal: (t: string) => void;
  onInterim: (t: string) => void;
  onStop: (transcript: string) => void;
  onTextSubmit: (text: string) => void;
  onTextMode?: () => void;
  onBack: () => void;
}) {
  const lang = useDashboard((s) => s.settings.language);
  const [elapsed, setElapsed] = useState(0);
  const [perm, setPerm] = useState<'pending' | 'granted' | 'denied' | 'unavailable' | 'unsupported'>('pending');
  const [hasMeter, setHasMeter] = useState(false);
  const [errorKind, setErrorKind] = useState<'network' | 'no-mic' | 'aborted' | 'language-not-supported' | 'other' | null>(null);
  const [errorRaw, setErrorRaw] = useState<string | null>(null);
  const [permRaw, setPermRaw] = useState<string | null>(null);
  const [silent, setSilent] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const [text, setText] = useState('');
  const [attempt, setAttempt] = useState(0);
  const finalRef = useRef('');
  const interimRef = useRef('');
  const elapsedRef = useRef(0);
  const timedOutRef = useRef(false);
  const heardRef = useRef(false);
  const meterRef = useRef<MicMeter | null>(null);
  const meterBarRef = useRef<HTMLSpanElement>(null);
  const listenerRef = useRef<{ start: () => void; stop: () => void } | null>(null);

  useEffect(() => {
    if (mode !== 'voice') return;
    let alive = true;
    let raf = 0;
    let timer = 0;
    let silentTimer = 0;
    setPerm('pending');
    setErrorKind(null);
    setErrorRaw(null);
    setPermRaw(null);
    setSilent(false);
    setTimedOut(false);
    setElapsed(0);
    setHasMeter(false);
    heardRef.current = false;
    finalRef.current = '';
    interimRef.current = '';
    elapsedRef.current = 0;
    timedOutRef.current = false;

    // Step 21 (T1): check recognition support BEFORE asking for the mic —
    // Firefox, Brave, in-app browsers and installed iOS apps have no
    // SpeechRecognition at all, so the old flow asked for mic permission
    // and then died silently inside recognition. Unsupported gets its own
    // honest state + the text-mode button, never a dead mic.
    if (!recognitionSupported()) {
      setPerm('unsupported');
      return () => {
        alive = false;
      };
    }

    // Permission first: a denied mic is caught here with a clear reason.
    requestMicAccess().then((access) => {
      if (!alive) {
        if (access.ok) access.meter?.stop();
        return;
      }
      if (!access.ok) {
        setPerm(access.reason);
        setPermRaw(access.raw ?? null);
        return;
      }
      setPerm('granted');
      meterRef.current = access.meter;
      setHasMeter(access.meter !== null);
      const l = createListener(speechLang, {
        onFinal: (t) => {
          heardRef.current = true;
          window.clearTimeout(silentTimer);
          finalRef.current = t;
          onFinal(t);
        },
        onInterim: (t) => {
          heardRef.current = true;
          interimRef.current = t;
          window.clearTimeout(silentTimer);
          onInterim(t);
        },
        onError: (kind, raw) => {
          if (kind === 'denied') setPerm('denied');
          else if (kind === 'network') { setErrorKind('network'); setErrorRaw(raw ?? null); }
          else if (kind === 'no-mic') { setErrorKind('no-mic'); setErrorRaw(raw ?? null); }
          else if (kind === 'aborted') { setErrorKind('aborted'); setErrorRaw(raw ?? null); }
          else if (kind === 'language-not-supported') { setErrorKind('language-not-supported'); setErrorRaw(raw ?? null); }
          else if (kind === 'no-speech') {
            // Recognition reports no-speech on its own short clock; the UI
            // shows the guidance only on the 15s window below, and keeps
            // listening either way.
          } else { setErrorKind('other'); setErrorRaw(raw ?? null); }
        },
      });
      listenerRef.current = l;
      l.start();
      // 15 seconds of zero input (no interim, no final, no audio peak):
      // show the guidance, but keep listening — the user may just be slow.
      silentTimer = window.setTimeout(() => {
        if (alive && !heardRef.current) setSilent(true);
      }, 15000);
      // Live level from the real mic analyser, painted straight onto the
      // bar (no React state per frame). No meter = no bar at all.
      const tick = () => {
        if (!alive) return;
        const meter = meterRef.current;
        if (meter) {
          const peak = meter.level();
          if (peak > 0.08) heardRef.current = true;
          if (meterBarRef.current) meterBarRef.current.style.width = `${Math.round(Math.min(1, peak * 2.2) * 100)}%`;
        }
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    });
    // Step 25 (N3): the screen promises "up to 2 minutes" (listenTimer),
    // but the clock ran past it — E2E #9 saw 02:18 with no auto-stop.
    // At 120s the mic stops for real: with speech heard, submit it like
    // Done does; with nothing heard, land on the timeout state below.
    // The timer freezes at 02:00. Retry resets the count (effect start).
    timer = window.setInterval(() => {
      elapsedRef.current += 1;
      setElapsed(elapsedRef.current);
      if (elapsedRef.current >= 120 && !timedOutRef.current) {
        timedOutRef.current = true;
        window.clearInterval(timer);
        listenerRef.current?.stop();
        meterRef.current?.stop();
        const heard = finalRef.current.trim() || interimRef.current.trim();
        if (heard) onStop(heard);
        else setTimedOut(true);
      }
    }, 1000);
    return () => {
      alive = false;
      window.clearInterval(timer);
      window.clearTimeout(silentTimer);
      cancelAnimationFrame(raf);
      listenerRef.current?.stop();
      listenerRef.current = null;
      meterRef.current?.stop();
      meterRef.current = null;
    };
    // speechLang is fixed for one listen session; attempt restarts it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, attempt]);

  const mm = String(Math.floor(elapsed / 60)).padStart(2, '0');
  const ss = String(elapsed % 60).padStart(2, '0');

  function retry() {
    setAttempt((a) => a + 1);
  }

  return (
    <>
      <h2>{mode === 'voice' ? t(lang, 'listenTitleVoice') : t(lang, 'panicWriteBtn')}</h2>
      {mode === 'voice' ? (
        <>
          <p aria-live="polite">{t(lang, 'listenTimer', { t: `${mm}:${ss}` })}</p>
          {perm === 'pending' && <p aria-live="polite">{t(lang, 'listenPermPending')}</p>}
          {perm === 'granted' && (
            <p aria-live="polite">
              <strong>{t(lang, 'listenHearing')}</strong> {silent ? t(lang, 'listenSilentHint') : t(lang, 'listenSpeakHint')}
            </p>
          )}
          <div className="transcript-box" aria-live="polite">
            {finalText}
            {interimText && <span className="interim">{interimText}</span>}
            {!finalText && !interimText && t(lang, 'listenTranscriptEmpty')}
          </div>
          {perm === 'granted' && hasMeter && (
            <div className="mic-level" role="meter" aria-label={t(lang, 'listenMicLevel')} aria-valuemin={0} aria-valuemax={100} aria-valuenow={0}>
              <span ref={meterBarRef} aria-hidden="true" />
            </div>
          )}
          {perm === 'denied' && (
            <div role="alert">
              <p className="step2-note">
                <strong>{t(lang, 'listenDeniedTitle')}</strong> {t(lang, 'listenDeniedBody')}
              </p>
              <div className="chip-row">
                <button type="button" className="rk-primary-btn" onClick={retry}>{t(lang, 'listenRetryMic')}</button>
                {onTextMode && (
                  <button type="button" className="rk-primary-btn" onClick={onTextMode}>{t(lang, 'panicWriteBtn')}</button>
                )}
              </div>
            </div>
          )}
          {perm === 'unavailable' && (
            <div role="alert">
              <p className="step2-note">{t(lang, 'listenUnavailable')}</p>
              {permRaw && <p className="note">{t(lang, 'listenDiag', { code: permRaw })}</p>}
            </div>
          )}
          {perm === 'unsupported' && (
            <div role="alert">
              <p className="step2-note">{t(lang, 'listenUnsupported')}</p>
              {onTextMode && (
                <button type="button" className="rk-primary-btn" onClick={onTextMode}>{t(lang, 'panicWriteBtn')}</button>
              )}
            </div>
          )}
          {errorKind === 'network' && (
            <div role="alert">
              <p className="step2-note">
                <strong>{t(lang, 'listenNetworkTitle')}</strong> {t(lang, 'listenNetworkBody')}
              </p>
              <button type="button" className="rk-primary-btn" onClick={retry}>{t(lang, 'listenRetry')}</button>
            </div>
          )}
          {errorKind === 'no-mic' && (
            <p className="step2-note" role="alert">
              <strong>{t(lang, 'listenNoMicTitle')}</strong> {t(lang, 'listenNoMicBody')}
            </p>
          )}
          {(errorKind === 'other' || errorKind === 'aborted' || errorKind === 'language-not-supported') && (
            <div role="alert">
              <p className="step2-note">
                {errorKind === 'aborted' ? (
                  <>
                    <strong>{t(lang, 'listenAbortedTitle')}</strong> {t(lang, 'listenAbortedBody')}
                  </>
                ) : errorKind === 'language-not-supported' ? (
                  <>
                    <strong>{t(lang, 'listenLangTitle')}</strong> {t(lang, 'listenLangBody')}
                  </>
                ) : (
                  t(lang, 'listenOtherError')
                )}
              </p>
              {errorRaw && <p className="note">{t(lang, 'listenDiag', { code: errorRaw })}</p>}
              <div className="chip-row">
                <button type="button" className="rk-primary-btn" onClick={retry}>{t(lang, 'listenRetry')}</button>
                {onTextMode && (
                  <button type="button" className="rk-primary-btn" onClick={onTextMode}>{t(lang, 'panicWriteBtn')}</button>
                )}
              </div>
            </div>
          )}
          {silent && perm === 'granted' && !errorKind && !timedOut && (
            <div role="alert">
              <p className="step2-note">
                <strong>{t(lang, 'listenSilentTitle')}</strong> {t(lang, 'listenSilentBody')}
              </p>
              <button type="button" className="rk-primary-btn" onClick={retry}>{t(lang, 'listenRetry')}</button>
            </div>
          )}
          {timedOut && (
            <div role="alert">
              <p className="step2-note">
                <strong>{t(lang, 'listenTimeoutTitle')}</strong> {t(lang, 'listenTimeoutBody')}
              </p>
              <div className="chip-row">
                <button type="button" className="rk-primary-btn" onClick={retry}>{t(lang, 'listenRetry')}</button>
                {onTextMode && (
                  <button type="button" className="rk-primary-btn" onClick={onTextMode}>{t(lang, 'panicWriteBtn')}</button>
                )}
              </div>
            </div>
          )}
          <div className="mic-wrap">
            <button
              type="button"
              className="mic-btn listening"
              onClick={() => {
                // Step 22 (M1): Done always leaves the Listen screen. The
                // old code showed a "nothing heard" note and stayed put
                // when the mic had failed — the user was trapped on a dead
                // mic screen (E2E #8: timer frozen at 00:21, no way
                // forward except the small back link). With nothing heard,
                // Done returns to the report start screen (Panic), where
                // voice / text / demo are one tap away. If only interim
                // text exists (no final result yet), submit that instead
                // of stranding the user on this screen.
                const heard = finalRef.current.trim() || interimText.trim();
                listenerRef.current?.stop();
                if (!heard) {
                  onBack();
                  return;
                }
                onStop(heard);
              }}
              aria-label={t(lang, 'listenStopAria')}
            >
              <MicIcon />
              <span className="mic-label">{t(lang, 'listenStopLabel')}</span>
            </button>
          </div>
          <p className="note">{t(lang, 'listenAfterMic')}</p>
          {onTextMode && (
            <button type="button" className="demo-link" onClick={onTextMode}>{t(lang, 'listenTextModeLink')}</button>
          )}
        </>
      ) : (
        <>
          <label htmlFor="listen-text" className="rk-label">{t(lang, 'listenTextLabel')}</label>
          <textarea
            id="listen-text"
            className="rk-input"
            rows={6}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={t(lang, 'listenTextPlaceholder')}
          />
          <button type="button" className="rk-primary-btn" disabled={text.trim().length < 3} onClick={() => onTextSubmit(text.trim())}>{t(lang, 'listenTextSubmit')}</button>
        </>
      )}
      <BackButton onBack={onBack} />
    </>
  );
}
