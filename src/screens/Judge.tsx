import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@astryxdesign/core/Button';
import { BackButton } from './shared';
import { useDashboard } from '../state/dashboardStore';
import { countAllEvidence } from '../engines/evidence/vault';
import { loadAck } from '../engines/ack/ack';
import { t } from '../i18n';

// Judge Mode: the seeded ₹20,000 UPI scenario in one button, no mic needed.
// For the demo: run it, then check each item below.
// Step 16 (bug 13): seeding switches the ACTIVE incident, so the button
// asks first — the current incident stays saved and is named in the warning.
// showTitle: only inside the report flow — there the shell H1 is
// "Fraud Report Karein", so the screen needs its own "Judge Mode" heading.
// On the #/judge route the shell H1 already says it (no duplicate).
// Step 21 (#10/D2): a persistent DEMO banner (fictional data, never a real
// case), a 4-step guided walkthrough, and a one-tap restore of the previous
// active incident — the demo sandbox never silently eats a real report.
export function JudgeScreen({
  active,
  rawId,
  prevActiveId,
  onRestore,
  onStart,
  onBack,
  showTitle = false,
}: {
  active?: { id: string; amount: string } | null;
  rawId?: string | null;
  prevActiveId?: string | null;
  onRestore?: () => void;
  onStart: () => void;
  onBack: () => void;
  showTitle?: boolean;
}) {
  const lang = useDashboard((s) => s.settings.language);
  const [confirming, setConfirming] = useState(false);
  return (
    <>
      {showTitle && <h2>{t(lang, 'judgeTitle')}</h2>}
      <p className="db-shield-alert" role="note">{t(lang, 'judgeDemoBanner')}</p>
      <p>{t(lang, 'judgeIntro')}</p>
      {active && (
        <p className="note">{t(lang, 'judgeActiveLabel')} {active.id} ({active.amount})</p>
      )}
      {prevActiveId && onRestore && (
        <p>
          <button type="button" className="demo-link" onClick={onRestore}>{t(lang, 'judgeRestoreBtn')}</button>
        </p>
      )}
      {!confirming ? (
        <Button label={t(lang, 'judgeSeedBtn')} variant="secondary" size="lg" width="100%" onClick={() => setConfirming(true)} />
      ) : (
        <section className="rk-card" role="alert">
          <h2>{t(lang, 'judgeWarnTitle')}</h2>
          <p>{active ? t(lang, 'judgeWarnBody', { id: active.id, amount: active.amount }) : t(lang, 'judgeWarnNoIncident')}</p>
          <Button label={active ? t(lang, 'judgeConfirmBtn') : t(lang, 'judgeSeedBtn')} variant="secondary" size="lg" width="100%" onClick={onStart} />
          <Button label={t(lang, 'judgeCancelBtn')} variant="ghost" size="lg" width="100%" onClick={() => setConfirming(false)} />
        </section>
      )}
      <section className="rk-card">
        <h2>{t(lang, 'judgeTourTitle')}</h2>
        <ul>
          <li>
            {rawId ? <Link to={`/incidents/${rawId}`}>{t(lang, 'judgeTourCap1')}</Link> : t(lang, 'judgeTourCap1')}
          </li>
          <li><Link to="/coach">{t(lang, 'judgeTourCap2')}</Link></li>
          <li><Link to="/shield">{t(lang, 'judgeTourCap3')}</Link></li>
          <li><Link to="/portal">{t(lang, 'judgeTourCap4')}</Link></li>
        </ul>
      </section>
      <section className="rk-card">
        <h2>{t(lang, 'judgeCheckTitle')}</h2>
        <ul>
          <li>{t(lang, 'judgeCheck1')}</li>
          <li>{t(lang, 'judgeCheck2')}</li>
          <li>{t(lang, 'judgeCheck3')}</li>
          <li>{t(lang, 'judgeCheck4')}</li>
          <li>{t(lang, 'judgeCheck5')}</li>
          <li>{t(lang, 'judgeCheck6')}</li>
        </ul>
      </section>
      <p className="note">{t(lang, 'judgeNote')}</p>
      <ImpactDashboard />
      <Demo60 rawId={rawId ?? null} />
      <p>
        <Link to="/settings">{t(lang, 'judgeClearLink')}</Link>
      </p>
      <BackButton onBack={onBack} />
    </>
  );
}

// Step 24 — Impact dashboard: LIVE counters from the device's own
// stored data only (incidents, evidence rows, follow-ups done, ack
// saved). No samples, no projections. The before/after timeline is
// built from the active incident's real timestamps; the minutes-saved
// figure is an estimate whose formula and assumption are shown on
// screen — never a guaranteed outcome, never a fabricated number.
function ImpactDashboard() {
  const lang = useDashboard((s) => s.settings.language);
  const incidents = useDashboard((s) => s.incidents);
  const followups = useDashboard((s) => s.followups);
  const active = useDashboard((s) => s.active());
  const [evidenceCount, setEvidenceCount] = useState<number | null>(null);
  useEffect(() => {
    countAllEvidence().then(setEvidenceCount).catch(() => setEvidenceCount(0));
  }, []);
  const ack = loadAck();
  const followupsDone = Object.values(followups).reduce(
    (n, per) => n + Object.values(per).filter((v) => v === 'done').length,
    0,
  );
  // Guided steps the victim actually completed: follow-ups marked done,
  // ack saved, Coach Done pressed, 1930 call tapped. Each step is worth
  // ~5 minutes of figuring out what to do next — OUR assumption, shown
  // on screen, not a measured result.
  const steps = followupsDone + (ack ? 1 : 0) + (active?.coachDoneAt ? 1 : 0) + (active?.callTappedAt ? 1 : 0);
  const minutes = steps * 5;
  const fmt = (iso: string | null | undefined) => (iso ? new Date(iso).toLocaleString('en-IN') : '—');
  return (
    <section className="rk-card" aria-label={t(lang, 'impactTitle')}>
      <h2>{t(lang, 'impactTitle')}</h2>
      <p>{t(lang, 'impactIntro')}</p>
      <div className="field-row"><span className="label">{t(lang, 'impactIncidents')}</span><span className="value">{incidents.length}</span></div>
      <div className="field-row"><span className="label">{t(lang, 'impactEvidence')}</span><span className="value">{evidenceCount ?? '…'}</span></div>
      <div className="field-row"><span className="label">{t(lang, 'impactFollowups')}</span><span className="value">{followupsDone}</span></div>
      <div className="field-row"><span className="label">{t(lang, 'impactAck')}</span><span className="value">{ack ? ack.ackNumber : '—'}</span></div>
      <h2>{t(lang, 'impactTimelineTitle')}</h2>
      {active ? (
        <ul>
          <li>{t(lang, 'impactBefore')} {active.fraudAtDisplay ?? '—'}</li>
          <li>{t(lang, 'impactAfter')}</li>
          <li>1930 call: {fmt(active.callTappedAt)}</li>
          <li>Coach done: {fmt(active.coachDoneAt)}</li>
          <li>Ack: {ack ? ack.ackNumber : '—'}</li>
          <li>Status: {active.status ?? '—'}</li>
        </ul>
      ) : (
        <p className="note">{t(lang, 'impactEmpty')}</p>
      )}
      <h2>{t(lang, 'impactMinutesTitle')}</h2>
      <p>{t(lang, 'impactMinutesFormula', { n: steps, m: minutes })}</p>
      <p className="note">{t(lang, 'impactMinutesNote')}</p>
    </section>
  );
}

// Step 24 — 60-second guided demo: six 10-second stops over the seeded
// demo, auto-advancing with a progress bar, skippable at any point. It
// only points at screens (links) — it never taps, calls, or files
// anything on the user's behalf.
const DEMO60_LINKS = ['/incidents', '/', '/coach', '/shield', '/vault', '/proof'];
function Demo60({ rawId }: { rawId: string | null }) {
  const lang = useDashboard((s) => s.settings.language);
  const [running, setRunning] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (!running) return;
    if (elapsed >= 60) {
      setRunning(false);
      setDone(true);
      return;
    }
    const id = window.setTimeout(() => setElapsed((e) => e + 1), 1000);
    return () => window.clearTimeout(id);
  }, [running, elapsed]);
  const step = Math.min(5, Math.floor(elapsed / 10));
  const stepKeys = ['demo60S1', 'demo60S2', 'demo60S3', 'demo60S4', 'demo60S5', 'demo60S6'];
  const stepLink = step === 0 && rawId ? `/incidents/${rawId}` : DEMO60_LINKS[step];
  const start = () => { setElapsed(0); setDone(false); setRunning(true); };
  const skip = () => { setRunning(false); setElapsed(0); setDone(false); };
  return (
    <section className="rk-card" aria-label={t(lang, 'demo60Title')}>
      <h2>{t(lang, 'demo60Title')}</h2>
      <p>{t(lang, 'demo60Intro')}</p>
      {!running && !done && (
        <Button label={t(lang, 'demo60Start')} variant="secondary" size="lg" width="100%" onClick={start} />
      )}
      {running && (
        <>
          <p aria-live="polite">
            <strong>{60 - elapsed}s</strong> — <Link to={stepLink}>{t(lang, stepKeys[step])}</Link>
          </p>
          <div className="db-progress" role="progressbar" aria-valuenow={elapsed} aria-valuemin={0} aria-valuemax={60}>
            <div className="db-progress-fill" style={{ width: `${Math.round((elapsed / 60) * 100)}%` }} />
          </div>
          <Button label={t(lang, 'demo60Skip')} variant="ghost" size="lg" width="100%" onClick={skip} />
        </>
      )}
      {done && <p className="note">{t(lang, 'demo60Done')}</p>}
    </section>
  );
}
