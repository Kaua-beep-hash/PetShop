import { useCallback, useEffect, useState } from 'react';
import { api, session, setUnauthorizedHandler } from './api.js';
import { ToastProvider } from './components/ui.jsx';
import Shell from './components/Shell.jsx';
import AuthScreen from './pages/AuthScreen.jsx';

export default function App() {
  const [user, setUser] = useState(() => session.get()); // { token, name, email, role }

  const logout = useCallback(() => {
    session.clear();
    setUser(null);
  }, []);

  // Qualquer 401 da API (token vencido) derruba a sessão e mostra o login.
  useEffect(() => setUnauthorizedHandler(logout), [logout]);

  const signIn = (auth) => {
    const s = { token: auth.token, name: auth.name, email: auth.email, role: auth.role };
    session.set(s);
    setUser(s);
  };

  return (
    <ToastProvider>
      <div className="blob" />
      {user ? <Shell user={user} onLogout={logout} /> : <AuthScreen onSignedIn={signIn} />}
    </ToastProvider>
  );
}
