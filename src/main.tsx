import '@/base/AppSession.ts';
import '@/index.css';
import '@/lib/dayjs/Setup.ts';
import '@/lib/koration/Setup.ts';

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from '@/App.tsx';
import { initThemeSync } from '@/state/themeStore.ts';

initThemeSync();

createRoot(document.getElementById('root')!).render(
    <StrictMode>
        <App />
    </StrictMode>,
);
