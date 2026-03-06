import api from '@/lib/api';
import { API_ENDPOINTS } from './endpoints';
import type { AuthResponse, User, ChatHistoryResponse, Conversation } from '@/types';

import type { ApiSuccessResponse } from '@/lib/api';

export const AuthService = {
    login: async (email: string, password: string): Promise<AuthResponse> => {
        const response = await api.post<never, ApiSuccessResponse<AuthResponse>>(API_ENDPOINTS.AUTH.LOGIN, { email, password });
        return response.data;
    },
    signup: async (username: string, email: string, password: string): Promise<AuthResponse> => {
        const response = await api.post<never, ApiSuccessResponse<AuthResponse>>(API_ENDPOINTS.AUTH.SIGNUP, { username, email, password });
        return response.data;
    },
    me: async (): Promise<User> => {
        const response = await api.get<never, ApiSuccessResponse<User>>(API_ENDPOINTS.AUTH.ME);
        return response.data;
    },
};

export const UserService = {
    getOnlineUsers: async (): Promise<User[]> => {
        const response = await api.get<never, ApiSuccessResponse<User[]>>(API_ENDPOINTS.USERS.ONLINE);
        return response.data || [];
    },
    search: async (query: string): Promise<User[]> => {
        const response = await api.get<never, ApiSuccessResponse<User[]>>(API_ENDPOINTS.USERS.SEARCH, {
            params: { q: query },
        });
        return response.data || [];
    },
};

export const ChatService = {
    getConversations: async (): Promise<Conversation[]> => {
        const response = await api.get<never, ApiSuccessResponse<Conversation[]>>(API_ENDPOINTS.MESSAGES.CONVERSATIONS);
        return response.data || [];
    },
    getHistory: async (userId: string, page: number = 1, limit: number = 50): Promise<ChatHistoryResponse> => {
        const response = await api.get<never, ApiSuccessResponse<ChatHistoryResponse>>(`${API_ENDPOINTS.MESSAGES.BASE}/${userId}`, {
            params: { page, limit },
        });
        return response.data || { messages: [], pagination: { page: 1, limit, totalCount: 0, totalPages: 0, hasMore: false } };
    },
};
