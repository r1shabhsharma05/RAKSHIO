import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Theme } from '@astryxdesign/core/theme'
import '@fontsource-variable/manrope'
import './index.css'
import './dashboard.css'
import App from './App.tsx'
import { rakshioTheme } from './theme/rakshioTheme'
import { ErrorBoundary } from './components/ErrorBoundary'
import { ToastProvider } from './components/Toast'

// Step 23 (B2): a bare deep link (e.g. /guide shared by a judge) must
// land on the route, not Home. Netlify's /* /index.html 200 serves the
// shell, but HashRouter only reads the hash — so a bare known path is
// rewritten to /#<path> before the first render. replace() keeps the
// history clean (no extra entry). Unknown paths (/, /index.html, asset
// 404s) fall through to the normal Home render.
const KNOWN_ROUTES = ['guide', 'shield', 'judge', 'donotpay', 'report', 'incidents', 'actions', 'coach', 'portal', 'bank', 'vault', 'care', 'proof', 'settings', 'triage'];
const barePath = window.location.pathname.replace(/^\/+|\/+$/g, '');
if (
  barePath &&
  !window.location.hash &&
  KNOWN_ROUTES.some((r) => barePath === r || barePath.startsWith(`${r}/`))
) {
  window.location.replace(`/#/${barePath}`);
} else {
  // Custom RAKSHIO theme (Calm palette via Astryx defineTheme) instead of
  // the neutral theme — library primitives now match the app's own palette.
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <Theme theme={rakshioTheme}>
        <ToastProvider>
          <ErrorBoundary onReset={() => window.location.assign('/')}>
            <App />
          </ErrorBoundary>
        </ToastProvider>
      </Theme>
    </StrictMode>,
  );
}

// Offline-first: the service worker caches the app shell on first visit.
// Production only, and never in dev (a worker would serve stale dev code).
// Registration failure (file://, no support) is silent — the app works
// exactly the same online.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js').catch(() => undefined);
  // Step 19 (A9): the worker can only cache requests that pass through
  // it, and this page's own JS/CSS loaded before it took control — so an
  // offline reload on the first visit served a blank page even with
  // skipWaiting + clients.claim. Tell the active worker which
  // same-origin assets the page loaded, so it can cache them.
  navigator.serviceWorker.ready
    .then((reg) => {
      const urls = [...document.querySelectorAll('script[src], link[rel="stylesheet"][href]')]
        .map((el) => (el as HTMLScriptElement).src || (el as HTMLLinkElement).href)
        .filter((u) => u.startsWith(location.origin));
      reg.active?.postMessage({ type: 'cache-assets', urls });
    })
    .catch(() => undefined);
}
