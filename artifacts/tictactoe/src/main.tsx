import { createRoot } from 'react-dom/client';

import App from './App';

import './index.css';

// This app defaults to a dark, glassmorphism theme (matching Telegram's own
// dark mode) whether it's running inside Telegram or standalone in a browser
// during development. The telegram-web-app.js SDK reports colorScheme:'light'
// even when it's just simulating itself outside of a real Telegram client, so
// we only trust that signal when we can tell the app was genuinely launched
// from Telegram (non-empty initData). Otherwise we default to dark.
const tg = window.Telegram?.WebApp;
const launchedFromTelegram = Boolean(tg?.initData);
if (!launchedFromTelegram || tg?.colorScheme !== 'light') {
  document.documentElement.classList.add('dark');
}

createRoot(document.getElementById('root')!).render(<App />);
