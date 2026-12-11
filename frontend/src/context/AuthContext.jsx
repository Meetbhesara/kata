import { createContext, useContext, useState } from 'react';
import { apiRequest } from '../api/client';

const STORAGE_KEY = 'eventhub_session';
const AuthContext = createContext(null);

function readStoredSession() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children, initialSession = null }) {
  const [session, setSession] = useState(() => initialSession || readStoredSession());

  function saveSession(nextSession) {
    setSession(nextSession);
    if (nextSession) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(nextSession));
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  }

  async function login({ email, password }) {
    const data = await apiRequest('/auth/login', {
      method: 'POST',
      body: { email, password },
    });
    saveSession({ user: data.user, token: data.token });
    return data.user;
  }

  async function register({ name, email, password }) {
    const data = await apiRequest('/auth/register', {
      method: 'POST',
      body: { name, email, password },
    });
    saveSession({ user: data.user, token: data.token });
    return data.user;
  }

  function logout() {
    saveSession(null);
  }

  return (
    <AuthContext.Provider
      value={{
        user: session ? session.user : null,
        token: session ? session.token : null,
        isAuthenticated: Boolean(session && session.token),
        isAdmin: Boolean(session && session.user && session.user.role === 'admin'),
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return context;
}
