import { useEffect, useRef, useState } from 'react';
import { useDashboard } from '../state/dashboardStore';
import { localStorageBytes } from '../state/incidents';
import { db } from '../engines/evidence/vault';
import { FollowUpList } from './FollowUp';
import { t, speechLangFor, type Lang } from '../i18n';
import { useToast } from '../components/Toast';
import {
  createListener,
  recognitionSupported,
  requestMicAccess,
  type MicErrorKind,
  type MicMeter,
} from '../voice/VoiceAdapter';

// Settings: language, Calm/Caregiver, speech, storage, export, delete, wipe.
// Every control writes a real setting or downloads/deletes real data.
export function SettingsPage() {
  const settings = useDashboard((s) => s.settings);
  const setSettings = useDashboard((s) => s.setSettings);
  const incidents = useDashboard((s) => s.incidents);
  const active = useDashboard((s) => s.active());
  const deleteIncident = useDashboard((s) => s.deleteIncident);
  const wipeAll = useDashboard((s) => s.wipeAll);
  const showToast = useToast();
  const [storageKb, setStorageKb] = useState(0);
  const [evidenceCount, setEvidenceCount] = useState(0);
  const [confirmWipe, setConfirmWipe] = useState(false);
  const lang = settings.language;

  useEffect(() => {
    setStorageKb(Math.round(localStorageBytes() / 1024));
    db.evidence.count().then(setEvidenceCount).catch(() => setEvidenceCount(0));
  }, [incidents.length]);

  function exportAll() {
    const payload = {
      exportedAt: new Date().toISOString(),
      app: 'RAKSHIO',
      incidents,
      settings,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'rakshio-export.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(t(lang, 'settingsExportToast'));
  }

  async function wipe() {
    await wipeAll();
    showToast(t(lang, 'settingsWipeToast'));
    window.location.assign('/#/');
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div>
        <p className="db-page-sub">{t(lang, 'settingsSub')}</p>
      </div>

      <section className="db-card" aria-label="Language and modes">
        <h2>{t(lang, 'settingsLangTitle')}</h2>
        <div className="db-setting-row">
          <div>
            <strong>{t(lang, 'settingsLangLabel')}</strong>
            <p className="db-muted">{t(lang, 'settingsLangHint')}</p>
          </div>
          <select
            className="db-input w-48 shrink-0"
            aria-label="Dashboard language"
            value={settings.language}
            onChange={(e) => {
              const language = e.target.value as Lang;
              // UI language drives the speech language: Hinglish/Hindi
              // speakers speak Hindi; only the English UI listens in English.
              setSettings({ language, speechLang: speechLangFor(language) });
            }}
          >
            <option value="en">English</option>
            <option value="hi">हिंदी</option>
            <option value="hg">Hinglish</option>
          </select>
        </div>
        <div className="db-setting-row">
          <div>
            <strong>{t(lang, 'settingsCalmTitle')}</strong>
            <p className="db-muted">{t(lang, 'settingsCalmHint')}</p>
          </div>
          <button
            type="button"
            className="db-toggle"
            role="switch"
            aria-checked={settings.calmPrompt}
            aria-label={t(lang, 'settingsCalmSwitch')}
            onClick={() => setSettings({ calmPrompt: !settings.calmPrompt })}
          />
        </div>
        <div className="db-setting-row">
          <div>
            <strong>{t(lang, 'settingsCaregiverTitle')}</strong>
            <p className="db-muted">{t(lang, 'settingsCaregiverHint')}</p>
          </div>
          <button
            type="button"
            className="db-toggle"
            role="switch"
            aria-checked={settings.caregiver}
            aria-label={t(lang, 'settingsCaregiverSwitch')}
            onClick={() => setSettings({ caregiver: !settings.caregiver })}
          />
        </div>
        <div className="db-setting-row">
          <div>
            <strong>{t(lang, 'settingsLargeType')}</strong>
            <p className="db-muted">{t(lang, 'settingsLargeTypeHint')}</p>
          </div>
          <button
            type="button"
            className="db-toggle"
            role="switch"
            aria-checked={settings.largeType}
            aria-label={t(lang, 'settingsLargeTypeSwitch')}
            onClick={() => setSettings({ largeType: !settings.largeType })}
          />
        </div>
      </section>

      <section className="db-card" aria-label="Speech settings">
        <h2>{t(lang, 'settingsSpeechTitle')}</h2>
        <div className="db-setting-row">
          <div>
            <strong>{t(lang, 'settingsSpeechLabel')}</strong>
            <p className="db-muted">{t(lang, 'settingsSpeechHint')}</p>
          </div>
          <select
            className="db-input w-48 shrink-0"
            aria-label="Speech language"
            value={settings.speechLang}
            onChange={(e) => setSettings({ speechLang: e.target.value as 'hi-IN' | 'en-IN' })}
          >
            <option value="hi-IN">Hindi (hi-IN)</option>
            <option value="en-IN">English (en-IN)</option>
          </select>
        </div>
        <div className="db-setting-row">
          <div>
            <strong>{t(lang, 'settingsTtsTitle')}</strong>
            <p className="db-muted">{t(lang, 'settingsTtsHint', { rate: settings.ttsRate.toFixed(2) })}</p>
          </div>
          <input
            type="range"
            min="0.5"
            max="1.25"
            step="0.05"
            value={settings.ttsRate}
            aria-label="TTS speed"
            onChange={(e) => setSettings({ ttsRate: Number(e.target.value) })}
            className="w-48 shrink-0"
          />
        </div>
        <p className="db-muted">{t(lang, 'settingsSpeechNote')}</p>
      </section>

      <MicTest />

      <section className="db-card" aria-label="Storage">
        <h2>{t(lang, 'settingsStorageTitle')}</h2>
        <div className="db-rows">
          <div className="db-row"><span className="k">{t(lang, 'settingsStorageLocal')}</span><span className="v">~{storageKb} KB</span></div>
          <div className="db-row"><span className="k">{t(lang, 'settingsStorageVault')}</span><span className="v">{evidenceCount}</span></div>
          <div className="db-row"><span className="k">{t(lang, 'settingsStorageIncidents')}</span><span className="v">{incidents.length}</span></div>
        </div>
        <div>
          <button type="button" className="db-btn db-btn-outline" onClick={exportAll}>
            {t(lang, 'settingsExportBtn')}
          </button>
        </div>
      </section>

      {active && (
        <section className="db-card" aria-label="Follow-up Guardian">
          <h2>{t(lang, 'guardianTitle')}</h2>
          <p className="db-muted">{t(lang, 'settingsActiveIncident')} {active.amount != null ? `₹${active.amount.toLocaleString('en-IN')}` : t(lang, 'unknown')} — {t(lang, 'settingsGuardianNoteB')}</p>
          <FollowUpList incident={active} />
        </section>
      )}

      <section className="db-card" aria-label="Delete incidents">
        <h2>{t(lang, 'settingsDeleteTitle')}</h2>
        {incidents.length === 0 ? (
          <p className="db-muted">{t(lang, 'settingsDeleteEmpty')}</p>
        ) : (
          <div className="db-rows">
            {incidents.map((i) => (
              <div key={i.id} className="db-setting-row">
                <div>
                  <strong>#{i.id.replace(/^rk-/, 'RK-').toUpperCase()}</strong>
                  <p className="db-muted">
                    {i.amount != null ? `₹${i.amount.toLocaleString('en-IN')}` : t(lang, 'unknown')} · {new Date(i.createdAt).toLocaleDateString('en-IN')}
                  </p>
                </div>
                <button type="button" className="db-btn db-btn-sm db-btn-outline" onClick={() => deleteIncident(i.id)}>
                  {t(lang, 'settingsDeleteBtn')}
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="db-card" aria-label="One-tap wipe">
        <h2>{t(lang, 'settingsWipeTitle')}</h2>
        <p className="db-muted">{t(lang, 'settingsWipeHint')}</p>
        {confirmWipe ? (
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <button type="button" className="db-btn db-btn-red" onClick={wipe}>
              {t(lang, 'settingsWipeConfirm')}
            </button>
            <button type="button" className="db-btn db-btn-outline" onClick={() => setConfirmWipe(false)}>
              {t(lang, 'settingsWipeCancel')}
            </button>
          </div>
        ) : (
          <div>
            <button type="button" className="db-btn db-btn-red" onClick={() => setConfirmWipe(true)}>
              {t(lang, 'settingsWipeBtn')}
            </button>
          </div>
        )}
      </section>
    </div>
  );
}

// Step 22 — Mic check: proves the mic + recognition work without a full
// report flow. Runs up to 10 seconds: a live level bar, then the exact
// result — what was heard, or the exact error kind + raw code. Same
// VoiceAdapter path as the Listen screen, so a pass here means the
// report-flow mic works too.
function MicTest() {
  const settings = useDashboard((s) => s.settings);
  const lang = settings.language;
  const [phase, setPhase] = useState<'idle' | 'listening' | 'heard' | 'silent' | 'failed'>('idle');
  const [heard, setHeard] = useState('');
  const [failTitle, setFailTitle] = useState('');
  const [failBody, setFailBody] = useState('');
  const [failRaw, setFailRaw] = useState<string | null>(null);
  const [hasMeter, setHasMeter] = useState(false);
  const aliveRef = useRef(true);
  const meterRef = useRef<MicMeter | null>(null);
  const meterBarRef = useRef<HTMLSpanElement>(null);
  const listenerRef = useRef<{ start: () => void; stop: () => void } | null>(null);
  const rafRef = useRef(0);
  const timerRef = useRef(0);

  function cleanup() {
    window.clearTimeout(timerRef.current);
    cancelAnimationFrame(rafRef.current);
    listenerRef.current?.stop();
    listenerRef.current = null;
    meterRef.current?.stop();
    meterRef.current = null;
  }

  useEffect(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
      cleanup();
    };
  }, []);

  function fail(kind: MicErrorKind | 'unsupported' | 'denied' | 'unavailable', raw?: string | null) {
    // Step 25 (N4): the Listen-screen bodies say "press Retry, or write
    // it below" — true on Listen (it has both buttons), false here (this
    // section has neither a Retry button nor a text box). The 'aborted'
    // and 'other' bodies get MicTest-only copy; the rest name Retry,
    // which the failed-phase button below is now actually labelled.
    const text: Record<string, [string, string]> = {
      denied: [t(lang, 'listenDeniedTitle'), t(lang, 'listenDeniedBody')],
      unavailable: [t(lang, 'listenUnavailable'), ''],
      unsupported: [t(lang, 'listenUnsupported'), ''],
      network: [t(lang, 'listenNetworkTitle'), t(lang, 'listenNetworkBody')],
      'no-mic': [t(lang, 'listenNoMicTitle'), t(lang, 'listenNoMicBody')],
      aborted: [t(lang, 'listenAbortedTitle'), t(lang, 'micTestAbortedBody')],
      'language-not-supported': [t(lang, 'listenLangTitle'), t(lang, 'listenLangBody')],
      other: [t(lang, 'micTestOtherError'), ''],
    };
    const [title, body] = text[kind] ?? text.other;
    setFailTitle(title);
    setFailBody(body);
    setFailRaw(raw ?? null);
    setPhase('failed');
    cleanup();
  }

  function stopTest() {
    cleanup();
    setPhase('idle');
  }

  async function run() {
    cleanup();
    setPhase('listening');
    setHeard('');
    setFailTitle('');
    setFailBody('');
    setFailRaw(null);
    setHasMeter(false);
    if (!recognitionSupported()) {
      fail('unsupported');
      return;
    }
    const access = await requestMicAccess();
    if (!aliveRef.current) {
      if (access.ok) access.meter?.stop();
      return;
    }
    if (!access.ok) {
      fail(access.reason, access.raw);
      return;
    }
    meterRef.current = access.meter;
    setHasMeter(access.meter !== null);
    const l = createListener(settings.speechLang, {
      onFinal: (text) => {
        setHeard(text);
        setPhase('heard');
        cleanup();
      },
      onInterim: () => undefined,
      onError: (kind, raw) => {
        // 'no-speech' is routine silence, not a failure — keep listening;
        // the 10s timer below ends the test.
        if (kind === 'no-speech') return;
        fail(kind, raw);
      },
    });
    listenerRef.current = l;
    l.start();
    const tick = () => {
      const meter = meterRef.current;
      if (meter && meterBarRef.current) {
        const peak = meter.level();
        meterBarRef.current.style.width = `${Math.round(Math.min(1, peak * 2.2) * 100)}%`;
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    timerRef.current = window.setTimeout(() => {
      cleanup();
      setPhase((p) => (p === 'listening' ? 'silent' : p));
    }, 10000);
  }

  return (
    <section className="db-card" aria-label="Mic check">
      <h2>{t(lang, 'micTestTitle')}</h2>
      <p className="db-muted">{t(lang, 'micTestHint')}</p>
      {phase === 'idle' && (
        <button type="button" className="db-btn db-btn-outline" onClick={run}>
          {t(lang, 'micTestRun')}
        </button>
      )}
      {phase === 'listening' && (
        <>
          <p aria-live="polite">{t(lang, 'micTestListening')}</p>
          {hasMeter && (
            <div className="mic-level" role="meter" aria-label={t(lang, 'micTestLevel')} aria-valuemin={0} aria-valuemax={100} aria-valuenow={0}>
              <span ref={meterBarRef} aria-hidden="true" />
            </div>
          )}
          <button type="button" className="db-btn db-btn-outline" onClick={stopTest}>
            {t(lang, 'micTestStop')}
          </button>
        </>
      )}
      {phase === 'heard' && (
        <>
          <p role="status">{t(lang, 'micTestHeard', { text: heard })}</p>
          <button type="button" className="db-btn db-btn-outline" onClick={run}>
            {t(lang, 'micTestRun')}
          </button>
        </>
      )}
      {phase === 'silent' && (
        <>
          <p role="alert">
            <strong>{t(lang, 'micTestSilentTitle')}</strong> {t(lang, 'micTestSilentBody')}
          </p>
          <button type="button" className="db-btn db-btn-outline" onClick={run}>
            {t(lang, 'listenRetry')}
          </button>
        </>
      )}
      {phase === 'failed' && (
        <>
          <div role="alert">
            <p className="db-muted">
              <strong>{failTitle}</strong> {failBody}
            </p>
            {failRaw && <p className="db-muted">{t(lang, 'listenDiag', { code: failRaw })}</p>}
          </div>
          <button type="button" className="db-btn db-btn-outline" onClick={run}>
            {t(lang, 'listenRetry')}
          </button>
        </>
      )}
    </section>
  );
}
