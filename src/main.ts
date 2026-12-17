import { mount } from 'svelte';
import '@fontsource/nunito/latin-400.css';
import '@fontsource/nunito/latin-600.css';
import '@fontsource/nunito/latin-800.css';
import './app.css';
import './app-modules.css';
import App from './App.svelte';
import { checkGitHub, onUpdateReady } from './lib/updates.svelte';
import { app, fillDemo } from './lib/store.svelte';

// Demoversie: bij het eerste bezoek meteen voorbeelddata tonen.
if (import.meta.env.VITE_DEMO === '1' && !localStorage.getItem('kompas.v1')) {
  app.profile.onboarded = true;
  fillDemo();
}

mount(App, { target: document.getElementById('app')! });

// Offline werken en updates via een service worker (alleen als de browser dat toestaat).
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  import('virtual:pwa-register')
    .then(({ registerSW }) => {
      const update = registerSW({
        onNeedRefresh: () => onUpdateReady(update),
        onRegisteredSW: (_url, reg) => {
          // Elk uur kijken of de server een nieuwe versie heeft.
          if (reg) setInterval(() => reg.update().catch(() => {}), 60 * 60 * 1000);
        }
      });
    })
    .catch(() => {});
}
checkGitHub();
