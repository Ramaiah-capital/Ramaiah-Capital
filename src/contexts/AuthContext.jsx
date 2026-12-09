import { createContext, useContext, useState, useEffect } from 'react';
import {
  authenticateAdmin,
  getCurrentAdminUser,
  logoutAdmin,
  hasPermission,
  isSuperAdmin,
  initializeAdminAuth,
} from '../services/userManagementService';
import { adminAuthClient, isSupabaseConfigured } from '../services/supabase';

const AuthContext = createContext(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    let subscription = null;

    const applyUser = (user) => {
      if (!active) return;
      setIsAuthenticated(!!user);
      setCurrentUser(user);
      setIsLoading(false);
    };

    const syncSession = () => applyUser(getCurrentAdminUser());

    // Restore the Supabase Auth session and resolve the staff profile.
    initializeAdminAuth().then(applyUser).catch(() => applyUser(null));

    window.addEventListener('adminSessionUpdated', syncSession);

    // Supabase Auth notifies us about sign-in, sign-out and token refresh.
    if (isSupabaseConfigured && adminAuthClient) {
      const { data } = adminAuthClient.auth.onAuthStateChange(() => {
        // Defer so we do not call Supabase Auth methods inside the callback.
        setTimeout(() => {
          initializeAdminAuth().then(applyUser).catch(() => applyUser(null));
        }, 0);
      });
      subscription = data?.subscription;
    }

    return () => {
      active = false;
      window.removeEventListener('adminSessionUpdated', syncSession);
      subscription?.unsubscribe();
    };
  }, []);

  const login = async (email, password) => {
    const result = await authenticateAdmin(email, password);

    if (result.success) {
      setIsAuthenticated(true);
      setCurrentUser(result.user);
      return { success: true, user: result.user };
    }

    return { success: false, error: result.error };
  };

  const logout = async () => {
    setIsAuthenticated(false);
    setCurrentUser(null);
    await logoutAdmin();
  };

  const checkPermission = (permission) => {
    return hasPermission(currentUser, permission);
  };

  const isAdmin = () => {
    return isSuperAdmin(currentUser);
  };

  return (
    <AuthContext.Provider
      value={{
        isAuthenticated,
        currentUser,
        isLoading,
        login,
        logout,
        checkPermission,
        isAdmin,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
