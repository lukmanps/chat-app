// API Endpoints

export const API_ENDPOINTS = {
    AUTH: {
        LOGIN: '/auth/login',
        SIGNUP: '/auth/signup',
        ME: '/auth/me',
    },
    USERS: {
        SEARCH: '/users/search',
        ONLINE: '/users/online',
    },
    MESSAGES: {
        BASE: '/messages',
        CONVERSATIONS: '/messages/conversations',
    },
} as const;
