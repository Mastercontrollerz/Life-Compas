import { mount } from 'svelte';
import '@fontsource/nunito/latin-400.css';
import '@fontsource/nunito/latin-600.css';
import '@fontsource/nunito/latin-800.css';
import './app.css';
import App from './App.svelte';

mount(App, { target: document.getElementById('app')! });

// Offline werken via een service worker (alleen als de browser dat toestaat).
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
