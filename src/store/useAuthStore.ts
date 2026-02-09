import { create } from 'zustand';
import AuthService, { User } from '../services/AuthService';

interface AuthState {
    user: User | null;
    isAuthenticated: boolean;
    isLoading: boolean;
    error: string | null;

    login: (email: string, password: string) => Promise<void>;
    register: (name: string, email: string, password: string) => Promise<void>;
    logout: () => Promise<void>;
    checkAuth: () => Promise<void>;
    clearError: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
    user: null,
    isAuthenticated: false,
    isLoading: true, // Start loading to check auth status on app start
    error: null,

    login: async (email, password) => {
        set({ isLoading: true, error: null });
        try {
            const user = await AuthService.login(email, password);
            set({ user, isAuthenticated: true, isLoading: false });
        } catch (error: any) {
            set({ error: error.message || 'Login failed', isLoading: false });
        }
    },

    register: async (name, email, password) => {
        set({ isLoading: true, error: null });
        try {
            const user = await AuthService.register(name, email, password);
            set({ user, isAuthenticated: true, isLoading: false });
        } catch (error: any) {
            set({ error: error.message || 'Registration failed', isLoading: false });
        }
    },

    logout: async () => {
        set({ isLoading: true, error: null });
        try {
            await AuthService.logout();
            set({ user: null, isAuthenticated: false, isLoading: false });
        } catch (error: any) {
            set({ error: error.message || 'Logout failed', isLoading: false });
        }
    },

    checkAuth: async () => {
        set({ isLoading: true });
        try {
            const user = await AuthService.getCurrentUser();
            if (user) {
                set({ user, isAuthenticated: true, isLoading: false });
            } else {
                set({ user: null, isAuthenticated: false, isLoading: false });
            }
        } catch (error) {
            // If checking auth fails, just assume logged out
            set({ user: null, isAuthenticated: false, isLoading: false });
        }
    },

    clearError: () => set({ error: null }),
}));
