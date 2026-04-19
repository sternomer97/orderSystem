import { createContext, useState, useContext, useEffect, useCallback } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user,    setUser]    = useState(null);
  // loading stays true until the session-restore attempt finishes so that
  // ProtectedRoute never flashes a redirect before we know if there's a valid token.
  const [loading, setLoading] = useState(true);

  // logout is defined with useCallback before useEffect because useEffect
  // lists it as a dependency — defining it inline would cause an infinite loop.
  const logout = useCallback(() => {
    setUser(null);
    localStorage.removeItem('token');
    delete api.defaults.headers.common['Authorization'];
  }, []);

  // On every page load: if a token exists, validate it server-side via /auth/me
  // rather than just decoding it locally. This catches tokens for deactivated
  // users and avoids trusting an expired or tampered JWT without verification.
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) { setLoading(false); return; }

    api.get('/auth/me')
      .then((res) => setUser(res.data.user))
      .catch(() => logout())         // invalid / expired token → force logout
      .finally(() => setLoading(false));
  }, [logout]);

  const login = (userData, token) => {
    setUser(userData);
    localStorage.setItem('token', token);
    api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
