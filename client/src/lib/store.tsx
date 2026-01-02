import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, Org } from './types';
import { api } from './api';

interface AppState {
  currentUser: User | null;
  currentOrg: Org | null;
  isLoading: boolean;
  isInitialized: boolean;
}

interface AppContextType extends AppState {
  setCurrentUser: (user: User, org: Org) => void;
  logout: () => void;
  switchOrg: (orgId: string) => Promise<void>;
  checkAuth: () => Promise<void>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState>({
    currentUser: null,
    currentOrg: null,
    isLoading: true,
    isInitialized: false,
  });

  // Check authentication status on mount
  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      const response = await api.getCurrentUser();
      setState({
        currentUser: response.user,
        currentOrg: response.org,
        isLoading: false,
        isInitialized: true,
      });
    } catch (error) {
      setState({
        currentUser: null,
        currentOrg: null,
        isLoading: false,
        isInitialized: true,
      });
    }
  };

  const setCurrentUser = (user: User, org: Org) => {
    setState({
      currentUser: user,
      currentOrg: org,
      isLoading: false,
      isInitialized: true,
    });
  };

  const logout = async () => {
    try {
      await api.logout();
    } catch (error) {
      console.error('Logout error:', error);
    }
    setState({
      currentUser: null,
      currentOrg: null,
      isLoading: false,
      isInitialized: true,
    });
    window.location.href = '/';
  };

  const switchOrg = async (orgId: string) => {
    try {
      const response = await api.switchOrg(orgId);
      setState(prev => ({
        ...prev,
        currentUser: prev.currentUser ? { ...prev.currentUser, currentOrgId: orgId } : null,
        currentOrg: response.org,
      }));
    } catch (error) {
      console.error('Switch org error:', error);
      throw error;
    }
  };

  return (
    <AppContext.Provider value={{
      ...state,
      setCurrentUser,
      logout,
      switchOrg,
      checkAuth,
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useAppStore() {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useAppStore must be used within an AppProvider');
  }
  return context;
}

// Legacy export for backward compatibility
export function useApp() {
  return useAppStore();
}
