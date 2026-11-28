import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { authAPI } from '../api';

export const useAuthStore = create(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      refreshToken: null,
      loading: true,
      sessionExpired: false,

      // Con un usuario guardado la app pinta al instante y revalida detrás;
      // antes cada recarga mostraba un spinner a pantalla completa.
      checkAuth: async () => {
        if (!get().token) { set({ loading: false, user: null }); return; }
        if (get().user) set({ loading: false });
        try {
          const { data } = await authAPI.me();
          set({ user: data.data, loading: false });
        } catch (err) {
          if (err.response?.status === 401 || err.response?.status === 403) {
            set({ user: null, token: null, refreshToken: null, loading: false });
          } else {
            set({ loading: false });
          }
        }
      },

      login: async (c) => {
        const { data } = await authAPI.login(c);
        set({ token: data.token, refreshToken: data.refreshToken, user: data.data, sessionExpired: false });
        get().checkAuth();
        return data;
      },
      register: async (d) => { const { data } = await authAPI.register(d); return data.data; },
      verifyOtp: async (d) => {
        const { data } = await authAPI.verifyOtp(d);
        if (data.token) {
          set({ user: data.data, token: data.token, refreshToken: data.refreshToken, sessionExpired: false });
          get().checkAuth();
        }
        return data;
      },
      resendOtp: async (e) => { await authAPI.resendOtp(e); },

      setTokens: (token, refreshToken) => set({ token, refreshToken }),
      setAuth: (user, token, refreshToken) => set({ user, token, refreshToken, sessionExpired: false }),
      logout: ({ expired = false } = {}) => set({ user: null, token: null, refreshToken: null, sessionExpired: expired }),
      clearExpired: () => set({ sessionExpired: false }),
      updateUser: (d) => set((s) => ({ user: s.user ? { ...s.user, ...d } : s.user })),
    }),
    {
      name: 'platty-auth',
      partialize: (s) => ({ token: s.token, refreshToken: s.refreshToken, user: s.user }),
    }
  )
);
