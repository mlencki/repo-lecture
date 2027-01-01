import './app/zod.ts';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/App.tsx';
import './styles/fonts.css';
import './styles/page.css';
import { startTheme } from './app/theme.ts';
import { startReloading } from './data/reload.ts';

// Before anything is drawn: the first words of the page are in the theme's colours too.
startTheme();
startReloading();

const root = document.getElementById('root');
if (root)
    createRoot(root).render(
        <StrictMode>
            <App />
        </StrictMode>,
    );
