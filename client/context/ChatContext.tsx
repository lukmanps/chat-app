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
import { useSocket } from './SocketContext';
import { ChatService } from '@/lib/api/services';
import type {
    Message,
    Conversation,
    User,
    ChatHistoryResponse,
} from '@/types';

interface ChatContextType {
    conversations: Conversation[];
    selectedUser: User | null;
    messages: Message[];
    typingUsers: Set<string>;
    loadingConversations: boolean;
    loadingMessages: boolean;
    error: string | null;
    sendMessage: (content: string) => Promise<Message | void>;
    selectUser: (user: User | null) => void;
    handleTyping: () => void;
    fetchConversations: () => Promise<void>;
    setError: (error: string | null) => void;
    fetchMoreMessages: () => Promise<void>;
    hasMoreMessages: boolean;
}

const ChatContext = createContext<ChatContextType | null>(null);

export function ChatProvider({ children }: { children: ReactNode }) {
    const { user, isAuthenticated } = useAuth();
    const { socket } = useSocket();

    const [conversations, setConversations] = useState<Conversation[]>([]);
    const [selectedUser, setSelectedUser] = useState<User | null>(null);
    const [messages, setMessages] = useState<Message[]>([]);
    const [typingUsers, setTypingUsers] = useState<Set<string>>(new Set());
    const [loadingConversations, setLoadingConversations] = useState(false);
    const [loadingMessages, setLoadingMessages] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [messagePage, setMessagePage] = useState(1);
    const [hasMoreMessages, setHasMoreMessages] = useState(true);
    const MESSAGE_LIMIT = 20; // Define a constant for message limit

    const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const isTypingRef = useRef(false);

    useEffect(() => {
        if (isAuthenticated) {
            fetchConversations();
        }
    }, [isAuthenticated]);

    useEffect(() => {
        if (selectedUser) {
            setMessagePage(1); // Reset page when selected user changes
            setHasMoreMessages(true); // Assume more messages initially
            fetchMessages(selectedUser._id, 1);
            if (socket) {
                socket.emit('markAsRead', { senderId: selectedUser._id });
            }
        } else {
            setMessages([]);
            setMessagePage(1);
            setHasMoreMessages(true);
        }
    }, [selectedUser?._id]);

    useEffect(() => {
        if (!socket) return;

        const handleReceiveMessage = (message: Message) => {
            const senderId =
                typeof message.sender === 'object' ? message.sender._id : message.sender;
            const receiverId =
                typeof message.receiver === 'object' ? message.receiver._id : message.receiver;
            const partnerId = senderId === user?.id ? receiverId : senderId;

            if (selectedUser && partnerId === selectedUser._id) {
                setMessages((prev) => [...prev, message]);
                socket.emit('markAsRead', { senderId });
            }

            updateConversationWithMessage(message);
        };

        const handleTyping = ({ userId }: { userId: string }) => {
            setTypingUsers((prev) => new Set([...prev, userId]));
        };

        const handleStopTyping = ({ userId }: { userId: string }) => {
            setTypingUsers((prev) => {
                const next = new Set(prev);
                next.delete(userId);
                return next;
            });
        };

        const handleMessagesRead = ({ readBy }: { readBy: string }) => {
            if (selectedUser && readBy === selectedUser._id) {
                setMessages((prev) =>
                    prev.map((msg) => {
                        const senderId =
                            typeof msg.sender === 'object' ? msg.sender._id : msg.sender;
                        if (senderId === user?.id && !msg.readAt) {
                            return { ...msg, readAt: new Date().toISOString() };
                        }
                        return msg;
                    })
                );
            }
        };

        socket.on('receiveMessage', handleReceiveMessage);
        socket.on('typing', handleTyping);
        socket.on('stopTyping', handleStopTyping);
        socket.on('messagesRead', handleMessagesRead);

        return () => {
            socket.off('receiveMessage', handleReceiveMessage);
            socket.off('typing', handleTyping);
            socket.off('stopTyping', handleStopTyping);
            socket.off('messagesRead', handleMessagesRead);
        };
    }, [socket, selectedUser, user]);

    const fetchConversations = async (): Promise<void> => {
        setLoadingConversations(true);
        setError(null);
        try {
            const data = await ChatService.getConversations();
            setConversations(data || []);
        } catch (error) {
            setError((error as Error).message);
        } finally {
            setLoadingConversations(false);
        }
    };

    const fetchMessages = async (userId: string, page: number): Promise<void> => {
        setLoadingMessages(true);
        setError(null);
        try {
            const data = await ChatService.getHistory(userId, page, MESSAGE_LIMIT);
            setMessages((prev) =>
                page === 1 ? data.messages : [...data.messages, ...prev]
            );
            setHasMoreMessages(data.messages.length === MESSAGE_LIMIT);
            setMessagePage(page);
        } catch (error) {
            setError((error as Error).message);
        } finally {
            setLoadingMessages(false);
        }
    };

    const fetchMoreMessages = useCallback(async (): Promise<void> => {
        if (!selectedUser || loadingMessages || !hasMoreMessages) return;
        await fetchMessages(selectedUser._id, messagePage + 1);
    }, [selectedUser, loadingMessages, hasMoreMessages, messagePage]);

    const sendMessage = useCallback(
        (content: string): Promise<Message | void> => {
            if (!socket || !selectedUser || !content.trim()) return Promise.resolve();

            return new Promise((resolve, reject) => {
                socket.emit(
                    'sendMessage',
                    { receiverId: selectedUser._id, content: content.trim() },
                    (response: { success: boolean; message: Message | string }) => {
                        if (response.success) {
                            const msg = response.message as Message;
                            setMessages((prev) => [...prev, msg]);
                            updateConversationWithMessage(msg);
                            resolve(msg);
                        } else {
                            reject(new Error(response.message as string));
                        }
                    }
                );
            });
        },
        [socket, selectedUser]
    );

    const updateConversationWithMessage = (message: Message): void => {
        const senderId =
            typeof message.sender === 'object' ? message.sender._id : message.sender;
        const receiverId =
            typeof message.receiver === 'object'
                ? message.receiver._id
                : message.receiver;
        const partnerId = senderId === user?.id ? receiverId : senderId;
        const partnerUsername =
            senderId === user?.id
                ? (message.receiver as User)?.username
                : (message.sender as User)?.username;

        setConversations((prev) => {
            const existingIndex = prev.findIndex((c) => c.user?._id === partnerId);

            const updated: Conversation = {
                user: {
                    _id: partnerId,
                    username: partnerUsername || 'Unknown',
                    email: '',
                    ...(existingIndex >= 0 ? prev[existingIndex].user : {}),
                },
                lastMessage: message.content,
                lastMessageAt: message.createdAt,
                unreadCount:
                    existingIndex >= 0
                        ? senderId !== user?.id && partnerId !== selectedUser?._id
                            ? (prev[existingIndex].unreadCount || 0) + 1
                            : prev[existingIndex].unreadCount
                        : senderId !== user?.id
                            ? 1
                            : 0,
            };

            let next: Conversation[];
            if (existingIndex >= 0) {
                next = [...prev];
                next[existingIndex] = updated;
            } else {
                next = [updated, ...prev];
            }

            return next.sort(
                (a, b) =>
                    new Date(b.lastMessageAt).getTime() -
                    new Date(a.lastMessageAt).getTime()
            );
        });
    };

    const handleTyping = useCallback((): void => {
        if (!socket || !selectedUser) return;

        if (!isTypingRef.current) {
            isTypingRef.current = true;
            socket.emit('typing', { receiverId: selectedUser._id });
        }

        if (typingTimeoutRef.current) {
            clearTimeout(typingTimeoutRef.current);
        }

        typingTimeoutRef.current = setTimeout(() => {
            isTypingRef.current = false;
            socket.emit('stopTyping', { receiverId: selectedUser._id });
        }, 2000);
    }, [socket, selectedUser]);

    const selectUser = useCallback((chatUser: User | null): void => {
        setSelectedUser(chatUser);
        setTypingUsers(new Set());

        if (chatUser) {
            setConversations((prev) =>
                prev.map((c) =>
                    c.user?._id === chatUser._id ? { ...c, unreadCount: 0 } : c
                )
            );
        }
    }, []);

    return (
        <ChatContext.Provider
            value={{
                conversations,
                selectedUser,
                messages,
                typingUsers,
                loadingConversations,
                loadingMessages,
                error,
                sendMessage,
                selectUser,
                handleTyping,
                fetchConversations,
                setError,
                fetchMoreMessages,
                hasMoreMessages,
            }}
        >
            {children}
        </ChatContext.Provider>
    );
}

export function useChat(): ChatContextType {
    const context = useContext(ChatContext);
    if (!context) {
        throw new Error('useChat must be used within a ChatProvider');
    }
    return context;
}
