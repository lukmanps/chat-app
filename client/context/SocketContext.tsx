'use client';

import {
    createContext,
    useContext,
    useState,
    useEffect,
    useCallback,
    useRef,
    type ReactNode,
} from 'react';
import { useAuth } from './AuthContext';
import { connectSocket, disconnectSocket } from '@/lib/socket';
import type { Socket } from 'socket.io-client';

interface SocketContextType {
    socket: Socket | null;
    connected: boolean;
    onlineUsers: Set<string>;
    isUserOnline: (userId: string) => boolean;
}

const SocketContext = createContext<SocketContextType | null>(null);

export function SocketProvider({ children }: { children: ReactNode }) {
    const { token, isAuthenticated } = useAuth();
    const [onlineUsers, setOnlineUsers] = useState<Set<string>>(new Set());
    const [connected, setConnected] = useState(false);
    const socketRef = useRef<Socket | null>(null);

    useEffect(() => {
        if (!isAuthenticated || !token) {
            disconnectSocket();
            setConnected(false);
            return;
        }

        const socket = connectSocket(token);
        socketRef.current = socket;

        socket.on('connect', () => {
            setConnected(true);
        });

        socket.on('disconnect', () => {
            setConnected(false);
        });

        socket.on('onlineUsers', (userIds: string[]) => {
            setOnlineUsers(new Set(userIds));
        });

        socket.on('userOnline', ({ userId }: { userId: string }) => {
            setOnlineUsers((prev) => new Set([...prev, userId]));
        });

        socket.on('userOffline', ({ userId }: { userId: string }) => {
            setOnlineUsers((prev) => {
                const next = new Set(prev);
                next.delete(userId);
                return next;
            });
        });

        return () => {
            socket.off('connect');
            socket.off('disconnect');
            socket.off('onlineUsers');
            socket.off('userOnline');
            socket.off('userOffline');
            disconnectSocket();
            socketRef.current = null;
            setConnected(false);
        };
    }, [isAuthenticated, token]);

    const isUserOnline = useCallback(
        (userId: string) => onlineUsers.has(userId),
        [onlineUsers]
    );

    return (
        <SocketContext.Provider
            value={{
                socket: socketRef.current,
                connected,
                onlineUsers,
                isUserOnline,
            }}
        >
            {children}
        </SocketContext.Provider>
    );
}

export function useSocket(): SocketContextType {
    const context = useContext(SocketContext);
    if (!context) {
        throw new Error('useSocket must be used within a SocketProvider');
    }
    return context;
}
