import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './lib/preload';
import App from './App';
import './styles.css';
import './topbar-full-width.css';
import './premium.css';
import './title-cards.css';
import './font-roboto.css';

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
