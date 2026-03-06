// Shared type definitions for the chat app

export interface User {
    _id: string;
    id?: string;
    username: string;
    email: string;
    isOnline?: boolean;
    lastSeen?: string;
}

export interface AuthUser {
    id: string;
    _id?: string;
    username: string;
    email: string;
}

export interface Message {
    _id: string;
    sender: User | string;
    receiver: User | string;
    content: string;
    readAt: string | null;
    createdAt: string;
    updatedAt: string;
}

export interface Conversation {
    user: User;
    lastMessage: string;
    lastMessageAt: string;
    unreadCount: number;
}

export interface Pagination {
    page: number;
    limit: number;
    totalCount: number;
    totalPages: number;
    hasMore: boolean;
}

export interface ChatHistoryResponse {
    messages: Message[];
    pagination: Pagination;
}

export interface AuthResponse {
    user: AuthUser;
    token: string;
}
