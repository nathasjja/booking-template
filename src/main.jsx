import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createHashRouter, RouterProvider } from 'react-router-dom';
import './theme/theme.css';
import './styles/global.css';
import Layout from './components/Layout.jsx';
import { ToastProvider } from './components/ui.jsx';
import Home from './pages/Home.jsx';
import Explore from './pages/Explore.jsx';
import Service from './pages/Service.jsx';
import Book from './pages/Book.jsx';
import Confirmed from './pages/Confirmed.jsx';
import Rewards from './pages/Rewards.jsx';
import Me from './pages/Me.jsx';
import Gift from './pages/Gift.jsx';
import Membership from './pages/Membership.jsx';
import Studio from './pages/Studio.jsx';
import NotFound from './pages/NotFound.jsx';

// Hash routing so the app works on any static host (GitHub Pages, Netlify) with no rewrites.
const router = createHashRouter([
  {
    element: <Layout />,
    children: [
      { path: '/', element: <Home /> },
      { path: '/explore', element: <Explore /> },
      { path: '/service/:id', element: <Service /> },
      { path: '/book', element: <Book /> },
      { path: '/book/:id', element: <Book /> },
      { path: '/confirmed/:id', element: <Confirmed /> },
      { path: '/rewards', element: <Rewards /> },
      { path: '/me', element: <Me /> },
      { path: '/gift', element: <Gift /> },
      { path: '/membership', element: <Membership /> },
      { path: '/studio', element: <Studio /> },
      { path: '*', element: <NotFound /> },
    ],
  },
]);

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ToastProvider>
      <RouterProvider router={router} />
    </ToastProvider>
  </StrictMode>,
);

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}
