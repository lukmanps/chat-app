import axios, { InternalAxiosRequestConfig, AxiosResponse, AxiosError } from 'axios';
import { getSession, signOut } from 'next-auth/react';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

export interface ApiSuccessResponse<T = unknown> {
    success: true;
    message: string;
    data: T;
}

export interface ApiErrorResponse {
    success: false;
    message: string;
    data: null;
}

export type ApiResponse<T = unknown> = ApiSuccessResponse<T> | ApiErrorResponse;

const api = axios.create({
    baseURL: `${API_URL}/api`,
    headers: {
        'Content-Type': 'application/json',
        "ngrok-skip-browser-warning": "true"
    },
    timeout: 15000,
});

// Request interceptor — attach JWT token
api.interceptors.request.use(
    async (config: InternalAxiosRequestConfig) => {
        if (typeof window !== 'undefined') {
            const session = await getSession();
            if (session?.accessToken) {
                config.headers.Authorization = `Bearer ${session.accessToken}`;
            }
        }
        return config;
    },
    (error: AxiosError) => Promise.reject(error)
);

// Response interceptor — unwrap data and handle 401
api.interceptors.response.use(
    (response: AxiosResponse<ApiResponse>) => response.data as unknown as AxiosResponse,
    (error: AxiosError<ApiErrorResponse>) => {
        if (error.response?.status === 401) {
            if (typeof window !== 'undefined') {
                signOut({ callbackUrl: '/login' });
            }
        }

        const message =
            error.response?.data?.message || error.message || 'Something went wrong';

        return Promise.reject(new Error(message));
    }
);

export default api;
