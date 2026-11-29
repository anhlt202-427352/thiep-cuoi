import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { wedding } from './config/wedding';
import { applyTheme } from './config/theme';
import { checkConfig } from './lib/configCheck';
import './index.css';

applyTheme();

if (import.meta.env.DEV) {
  const problems = checkConfig(wedding);
  if (problems.length > 0) {
    console.warn(`[wedding.ts] Cần kiểm tra cấu hình:\n- ${problems.join('\n- ')}`);
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
