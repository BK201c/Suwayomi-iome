import '@/base/AppSession.ts';
import '@/index.css';
import '@/lib/dayjs/Setup.ts';

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from '@/App.tsx';
import { initThemeSync } from '@/state/themeStore.ts';

if (typeof window !== 'undefined' && window.location.search.includes('_cb=')) {
    const cleanUrl = new URL(window.location.href);
    cleanUrl.searchParams.delete('_cb');
    window.history.replaceState(window.history.state, '', cleanUrl.toString());
}

initThemeSync();

createRoot(document.getElementById('root')!).render(
    <StrictMode>
        <App />
    </StrictMode>,
);
