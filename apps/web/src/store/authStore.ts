import { create } from 'zustand';

interface AuthState {
  token: string | null;
  setToken: (token: string) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  token: typeof window !== 'undefined' ? localStorage.getItem('fincore_token') : null,
  setToken: (token) => {
    localStorage.setItem('fincore_token', token);
    set({ token });
  },
  logout: () => {
    localStorage.removeItem('fincore_token');
    set({ token: null });
  },
}));