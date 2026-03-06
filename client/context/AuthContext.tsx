'use client';

import {
    createContext,
    useContext,
    type ReactNode,
} from 'react';
import { useSession, signIn, signOut, SessionProvider } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { disconnectSocket } from '@/lib/socket';
import type { AuthUser } from '@/types';

interface AuthContextType {
    user: AuthUser | null;
    token: string | null;
    loading: boolean;
    login: (email: string, password: string) => Promise<void>;
    signup: (username: string, email: string, password: string) => Promise<void>;
    logout: () => void;
    isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
    return (
        <SessionProvider>
            <AuthContextProvider>{children}</AuthContextProvider>
        </SessionProvider>
    );
}

function AuthContextProvider({ children }: { children: ReactNode }) {
    const { data: session, status } = useSession();
    const router = useRouter();

    const loading = status === 'loading';
    const user = session?.user || null;
    const token = session?.accessToken || null;
    const isAuthenticated = status === 'authenticated';

    const login = async (email: string, password: string) => {

        const result = await signIn('credentials', {
            redirect: false,
            email,
            password,
            isSignup: 'false',
        });

        if (result?.error) {
            throw new Error(result.error);
        }
        router.push('/chat');
    };

    const signup = async (username: string, email: string, password: string) => {
        const result = await signIn('credentials', {
            redirect: false,
            username,
            email,
            password,
            isSignup: 'true',
        });

        if (result?.error) {
            throw new Error(result.error);
        }
        router.push('/chat');
    };

    const logout = () => {
        disconnectSocket();
        signOut({ callbackUrl: '/login' });
    };

    return (
        <AuthContext.Provider
            value={{
                user,
                token,
                loading,
                login,
                signup,
                logout,
                isAuthenticated,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth(): AuthContextType {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
}
