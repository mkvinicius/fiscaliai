import React, { createContext, useContext, useState, useEffect } from 'react';
import { User } from './types';
import { api } from './api';

interface AppState {
  currentUser: User | null;
  isLoading: boolean;
  isInitialized: boolean;
}

interface AppContextType extends AppState {
  setCurrentUser: (user: User) => void;
  logout: () => void;
  checkAuth: () => Promise<void>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState>({
    currentUser: null,
    isLoading: true,
    isInitialized: false,
  });

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      const response = await api.getCurrentUser();
      setState({
        currentUser: response.user,
        isLoading: false,
        isInitialized: true,
      });
    } catch (error) {
      setState({
        currentUser: null,
        isLoading: false,
        isInitialized: true,
      });
    }
  };

  const setCurrentUser = (user: User) => {
    setState({ currentUser: user, isLoading: false, isInitialized: true });
  };

  const logout = async () => {
    try {
      await api.logout();
    } catch (e) {}
    setState({ currentUser: null, isLoading: false, isInitialized: true });
    window.location.href = '/';
  };

  return (
    <AppContext.Provider value={{ ...state, setCurrentUser, logout, checkAuth }}>
      {children}
    </AppContext.Provider>
  );
}

export function useAppStore() {
  const context = useContext(AppContext);
  if (!context) throw new Error('useAppStore must be used within AppProvider');
  return context;
}

export function useApp() {
  return useAppStore();
}
