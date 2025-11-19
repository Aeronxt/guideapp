import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import SpaApp from './SpaApp';

import '../../app/globals.css';

const container = document.getElementById('root');

if (container) {
  const root = ReactDOM.createRoot(container);
  root.render(
    <React.StrictMode>
      <BrowserRouter>
        <SpaApp />
      </BrowserRouter>
    </React.StrictMode>,
  );
}
