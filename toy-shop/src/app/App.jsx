import { useEffect, useState } from 'react';
import { BrowserRouter, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from '../features/auth/hooks/useAuth.js';
import { CartProvider, useCart } from '../features/cart/hooks/useCart.js';
import { AccountDataProvider } from '../features/account/AccountDataContext.jsx';
import Footer from '../shared/components/Footer/Footer.jsx';
import Header from '../shared/components/Header/Header.jsx';
import AuthPage from '../pages/Auth/AuthPage.jsx';
import AppRoutes from './routes.jsx';
import './App.css';

function AppContent() {
  const cart = useCart();
  const auth = useAuth();
  const location = useLocation();
  const isHome = location.pathname === '/';

  useEffect(() => {
    if (!isHome || !location.hash) return undefined;

    let attempts = 0;
    let frameId;
    const scrollToSection = () => {
      const section = document.getElementById(
        decodeURIComponent(location.hash.slice(1))
      );

      if (section) {
        section.scrollIntoView({ behavior: 'smooth' });
      } else if (attempts < 10) {
        attempts += 1;
        frameId = window.requestAnimationFrame(scrollToSection);
      }
    };

    frameId = window.requestAnimationFrame(scrollToSection);
    return () => window.cancelAnimationFrame(frameId);
  }, [isHome, location.hash]);
  const [showWelcomeAuth, setShowWelcomeAuth] = useState(
    () =>
      location.pathname === '/' &&
      !auth.user &&
      !sessionStorage.getItem('auth-prompt-dismissed')
  );

  function closeWelcomeAuth() {
    sessionStorage.setItem('auth-prompt-dismissed', 'true');
    setShowWelcomeAuth(false);
  }

  return (
    <div className={`app-shell${isHome ? ' app-shell--home' : ''}`}>
      <Header cartCount={cart.itemCount} user={auth.user} isHome={isHome} />
      <main
        className={isHome ? 'page-content page-content--home' : 'page-content'}
      >
        {cart.error && (
          <div className="notice form-message--error" role="alert">
            <p>{cart.error}</p>
            <button onClick={() => cart.refreshCart()} type="button">
              Повторити синхронізацію
            </button>
            <button onClick={cart.clearError} type="button">
              Закрити
            </button>
          </div>
        )}
        <AppRoutes />
      </main>
      <Footer isHome={isHome} />
      {showWelcomeAuth && !auth.loading && !auth.user && (
        <div
          className="auth-prompt-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeWelcomeAuth();
          }}
        >
          <div
            aria-label={
              location.pathname === '/login' ? 'Вхід до акаунту' : 'Реєстрація'
            }
            aria-modal="true"
            className="auth-prompt-dialog"
            role="dialog"
          >
            <AuthPage
              isModal
              mode={location.pathname === '/login' ? 'login' : 'registration'}
              onClose={closeWelcomeAuth}
            />
          </div>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AccountDataProvider>
          <CartProvider>
            <AppContent />
          </CartProvider>
        </AccountDataProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
