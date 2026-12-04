import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { AppProviders } from './app/providers';
import './styles/index.css';

const container = document.getElementById('root');

if (container === null) {
  throw new Error('Root container missing from index.html');
}

createRoot(container).render(
  <StrictMode>
    <AppProviders />
  </StrictMode>,
);
