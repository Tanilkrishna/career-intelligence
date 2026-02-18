import { createContext, useState, useEffect, useContext } from 'react';
import * as auth from '../services/auth';
import api from '../services/api';

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = auth.getToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    api.get('/auth/me')
      .then((res) => {
        if (res.data) {
          setUser(res.data);
        } else {
          auth.logout();
          setUser(null);
        }
      })
      .catch(() => {
        auth.logout();
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  async function loginUser(email, password) {
    const data = await auth.login(email, password);
    if (data.user) setUser(data.user);
    return data;
  }

  async function registerUser(email, password) {
    const data = await auth.register(email, password);
    if (data.user) setUser(data.user);
    return data;
  }

  function logoutUser() {
    auth.logout();
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, setUser, loading, loginUser, registerUser, logoutUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
