// Select the renderer for the workspace or overlay window.
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import OverlayIndicator from './OverlayIndicator';
import './index.css';

const isOverlay = window.location.hash === '#/overlay';

createRoot(document.getElementById('root')!).render(
  <StrictMode>{isOverlay ? <OverlayIndicator /> : <App />}</StrictMode>,
);
