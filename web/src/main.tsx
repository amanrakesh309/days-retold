import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { App } from './App';
import './styles.css';
import './app/app-frame.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode><BrowserRouter><App /></BrowserRouter></StrictMode>,
);

import './app/journal-flow.css';
import './app/editorial.css';
import './app/workspace.css';

import './app/paper.css';

import './app/writing-flow.css';
import './app/illustrations.css';
