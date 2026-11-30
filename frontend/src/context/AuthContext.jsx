import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('lifelink_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [token, setToken] = useState(() => localStorage.getItem('lifelink_token'));
  const [loading, setLoading] = useState(() => {
    const hasCachedSession = Boolean(localStorage.getItem('lifelink_user') && localStorage.getItem('lifelink_token'));
    return !hasCachedSession;
  });
  const [isMySQLConnected, setIsMySQLConnected] = useState(false);

  useEffect(() => {
    checkHealthAndSession();
  }, []);

  const checkHealthAndSession = async () => {
    try {
      const tasks = [api.get('/health')];
      if (token) {
        tasks.push(api.get('/auth/me'));
      }

      const results = await Promise.allSettled(tasks);
      const healthResult = results[0];
      const meResult = token ? results[1] : null;

      if (healthResult.status === 'fulfilled' && healthResult.value?.data) {
        setIsMySQLConnected(Boolean(healthResult.value.data.mysql_connected));
      }

      if (meResult) {
        if (meResult.status === 'fulfilled' && meResult.value?.data?.success) {
          setUser(meResult.value.data.user);
          localStorage.setItem('lifelink_user', JSON.stringify(meResult.value.data.user));
          if (meResult.value.data.isMySQLConnected !== undefined) {
            setIsMySQLConnected(Boolean(meResult.value.data.isMySQLConnected));
          }
        } else if (meResult.status === 'rejected') {
          const status = meResult.reason?.response?.status;
          // Only clear credentials on explicit auth rejection, never on transient low-network timeout
          if (status === 401 || status === 403) {
            setUser(null);
            setToken(null);
            localStorage.removeItem('lifelink_token');
            localStorage.removeItem('lifelink_user');
          }
        }
      }
    } catch (err) {
      console.warn('Session verification fallback:', err.message);
    } finally {
      setLoading(false);
    }
  };

  const login = async (username, password = 'Password@123') => {
    try {
      const res = await api.post('/auth/login', { username, password });
      if (res.data && res.data.success) {
        const { token: jwtToken, user: userData } = res.data;
        setToken(jwtToken);
        setUser(userData);
        localStorage.setItem('lifelink_token', jwtToken);
        localStorage.setItem('lifelink_user', JSON.stringify(userData));
        return { success: true };
      }
      return { success: false, message: res.data.message || 'Login failed' };
    } catch (err) {
      return {
        success: false,
        message: err.response?.data?.message || err.message || 'Login connection failed',
      };
    }
  };

  const quickLogin = async (username) => {
    return await login(username, 'Password@123');
  };

  const register = async (formData) => {
    try {
      const res = await api.post('/auth/register', formData);
      return res.data;
    } catch (err) {
      return {
        success: false,
        message: err.response?.data?.message || err.message || 'Registration request failed',
      };
    }
  };

  const fetchPendingApprovals = async () => {
    try {
      const res = await api.get('/auth/pending-approvals');
      return res.data;
    } catch (err) {
      return {
        success: false,
        pendingUsers: [],
        message: err.response?.data?.message || err.message,
      };
    }
  };

  const approveUser = async (userId) => {
    try {
      const res = await api.post(`/auth/approve-user/${userId}`);
      return res.data;
    } catch (err) {
      return {
        success: false,
        message: err.response?.data?.message || err.message || 'Approval failed',
      };
    }
  };

  const rejectUser = async (userId) => {
    try {
      const res = await api.post(`/auth/reject-user/${userId}`);
      return res.data;
    } catch (err) {
      return {
        success: false,
        message: err.response?.data?.message || err.message || 'Rejection failed',
      };
    }
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('lifelink_token');
    localStorage.removeItem('lifelink_user');
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isMySQLConnected,
        login,
        quickLogin,
        register,
        fetchPendingApprovals,
        approveUser,
        rejectUser,
        logout,
        checkHealthAndSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);

