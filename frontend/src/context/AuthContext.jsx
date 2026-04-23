import { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { authAPI, setAccessToken, clearAccessToken } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const isAuthenticated = !!user;
  const isAdmin = user?.role === 'admin';

  // Try to restore session on mount
  useEffect(() => {
    const restoreSession = async () => {
      try {
        // If we had a token in memory (unlikely on fresh load but handles HMR)
        const res = await authAPI.getProfile();
        setUser(res.data);
      } catch {
        clearAccessToken();
        setUser(null);
      } finally {
        setLoading(false);
      }
    };
    restoreSession();
  }, []);

  const login = useCallback(async (credentials) => {
    const res = await authAPI.login(credentials);
    const { access_token, user: userData } = res.data;
    setAccessToken(access_token);
    // Fetch full profile
    try {
      const profileRes = await authAPI.getProfile();
      setUser(profileRes.data);
    } catch {
      setUser(userData || { email: credentials.email });
    }
    return res.data;
  }, []);

  const register = useCallback(async (data) => {
    const res = await authAPI.register(data);
    // Auto-login after register
    if (res.data.access_token) {
      setAccessToken(res.data.access_token);
      try {
        const profileRes = await authAPI.getProfile();
        setUser(profileRes.data);
      } catch {
        setUser(res.data.user || { email: data.email, full_name: data.full_name });
      }
    }
    return res.data;
  }, []);

  const logout = useCallback(async () => {
    try {
      await authAPI.logout();
    } catch {
      // Ignore logout errors
    } finally {
      clearAccessToken();
      setUser(null);
    }
  }, []);

  const updateProfile = useCallback(async (data) => {
    const res = await authAPI.updateProfile(data);
    setUser(res.data);
    return res.data;
  }, []);

  const value = {
    user,
    loading,
    isAuthenticated,
    isAdmin,
    login,
    register,
    logout,
    updateProfile,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

export default AuthContext;
