'use client';

import { useChat } from '@/context/ChatContext';
import { useSocket } from '@/context/SocketContext';
import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useDebounce } from '@/hooks/useDebounce';
import { UserService } from '@/lib/api/services';
import type { User } from '@/types';

function formatTime(dateString: string): string {
    if (!dateString) return '';
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffDays === 0) {
        return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } else if (diffDays === 1) {
        return 'Yesterday';
    } else if (diffDays < 7) {
        return date.toLocaleDateString([], { weekday: 'short' });
    }
    return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

interface SidebarProps {
    onMobileClose?: () => void;
}

export default function Sidebar({ onMobileClose }: SidebarProps) {
    const { conversations, selectedUser, selectUser, loadingConversations } =
        useChat();
    const { isUserOnline } = useSocket();
    const { user, logout } = useAuth();

    const [searchQuery, setSearchQuery] = useState('');
    const debouncedSearchQuery = useDebounce(searchQuery, 400);

    const [searchResults, setSearchResults] = useState<User[]>([]);
    const [isSearching, setIsSearching] = useState(false);
    const [searchMode, setSearchMode] = useState(false);

    useEffect(() => {
        const performSearch = async () => {
            if (!debouncedSearchQuery.trim()) {
                setSearchResults([]);
                setSearchMode(false);
                setIsSearching(false);
                return;
            }

            try {
                const results = await UserService.search(debouncedSearchQuery);
                setSearchResults(results);
            } catch (err) {
                console.error('Search failed:', (err as Error).message);
                setSearchResults([]);
            } finally {
                setIsSearching(false);
            }
        };

        performSearch();
    }, [debouncedSearchQuery]);

    const handleSearchChange = (query: string) => {
        setSearchQuery(query);
        if (query.trim()) {
            setSearchMode(true);
            setIsSearching(true);
        } else {
            setSearchMode(false);
            setIsSearching(false);
            setSearchResults([]);
        }
    };

    const handleSelectUser = (chatUser: User) => {
        selectUser(chatUser);
        setSearchQuery('');
        setSearchResults([]);
        setSearchMode(false);
        onMobileClose?.();
    };

    const displayList = searchMode ? searchResults : conversations;

    return (
        <div className="flex flex-col h-full bg-[#17212b] border-r border-[#0e1621]">
            {/* Header */}
            <div className="flex-shrink-0 px-4 py-3 border-b border-[#0e1621]">
                <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-[#5288c1] flex items-center justify-center text-white font-bold text-sm uppercase">
                            {user?.username?.[0] || '?'}
                        </div>
                        <div>
                            <h1 className="text-lg font-bold text-white tracking-tight">
                                Chats
                            </h1>
                            <p className="text-xs text-slate-500 capitalize">
                                {user?.username}
                            </p>
                        </div>
                    </div>
                    <button
                        onClick={logout}
                        className="p-2 text-slate-400 hover:text-white hover:bg-[#202b36] rounded-full transition-all duration-200"
                        title="Logout"
                    >
                        <svg
                            xmlns="http://www.w3.org/2000/svg"
                            className="w-5 h-5"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                            strokeWidth={2}
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
                            />
                        </svg>
                    </button>
                </div>

                {/* Search */}
                <div className="relative">
                    <svg
                        xmlns="http://www.w3.org/2000/svg"
                        className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={2}
                    >
                        <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                        />
                    </svg>
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => handleSearchChange(e.target.value)}
                        placeholder="Search"
                        className="w-full pl-10 pr-4 py-2 bg-[#242f3d] border-none rounded-full text-sm text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-[#5288c1] transition-all duration-200"
                    />
                    {searchQuery && (
                        <button
                            onClick={() => {
                                handleSearchChange('');
                            }}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                        >
                            <svg
                                xmlns="http://www.w3.org/2000/svg"
                                className="w-4 h-4"
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                                strokeWidth={2}
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    d="M6 18L18 6M6 6l12 12"
                                />
                            </svg>
                        </button>
                    )}
                </div>
            </div>

            {/* Conversations / Search Results */}
            <div className="flex-1 overflow-y-auto custom-scrollbar">
                {searchMode && (
                    <div className="px-4 py-2">
                        <p className="text-xs text-slate-500 uppercase tracking-wider font-medium">
                            {isSearching
                                ? 'Searching...'
                                : `${(searchResults || []).length} user${(searchResults || []).length !== 1 ? 's' : ''
                                } found`}
                        </p>
                    </div>
                )}

                {loadingConversations && !searchMode ? (
                    <div className="px-2 py-3 space-y-1">
                        {[...Array(5)].map((_, i) => (
                            <div key={i} className="flex items-center gap-3 px-2 py-2 animate-pulse rounded-xl">
                                <div className="w-12 h-12 rounded-full bg-[#242f3d]" />
                                <div className="flex-1 space-y-2">
                                    <div className="h-4 bg-[#242f3d] rounded w-24" />
                                    <div className="h-3 bg-[#242f3d]/60 rounded w-36" />
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (displayList || []).length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full px-6 text-center">
                        <div className="w-16 h-16 rounded-full bg-slate-800/50 flex items-center justify-center mb-4">
                            <svg
                                xmlns="http://www.w3.org/2000/svg"
                                className="w-8 h-8 text-slate-600"
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                                strokeWidth={1.5}
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                                />
                            </svg>
                        </div>
                        <p className="text-slate-400 text-sm font-medium">
                            {searchMode ? 'No users found' : 'No conversations yet'}
                        </p>
                        <p className="text-slate-600 text-xs mt-1">
                            {searchMode
                                ? 'Try a different search'
                                : 'Search for users to start chatting'}
                        </p>
                    </div>
                ) : (
                    <div className="py-1">
                        {(displayList || []).map((item) => {
                            const chatUser: User = searchMode
                                ? (item as User)
                                : (item as { user: User }).user;
                            const isActive = selectedUser?._id === chatUser?._id;
                            const online = isUserOnline(chatUser?._id);
                            const convItem = !searchMode
                                ? (item as {
                                    lastMessage?: string;
                                    lastMessageAt?: string;
                                    unreadCount?: number;
                                })
                                : null;

                            return (
                                <button
                                    key={chatUser?._id}
                                    onClick={() => handleSelectUser(chatUser)}
                                    className={`w-[calc(100%-16px)] mx-2 my-0.5 flex items-center gap-3 px-3 py-2.5 rounded-xl transition-colors duration-150 ${isActive
                                        ? 'bg-[#2b5278]'
                                        : 'hover:bg-[#202b36]'
                                        }`}
                                >
                                    {/* Avatar */}
                                    <div className="relative flex-shrink-0">
                                        <div
                                            className="w-12 h-12 rounded-full flex items-center justify-center text-white font-semibold text-sm uppercase bg-[#5288c1]"
                                        >
                                            {chatUser?.username?.[0] || '?'}
                                        </div>
                                        <span
                                            className={`absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full border-2 border-[#17212b] transition-colors duration-300 ${online ? 'bg-emerald-400' : 'bg-slate-500'
                                                }`}
                                        />
                                    </div>

                                    {/* Info */}
                                    <div className="flex-1 min-w-0 text-left">
                                        <div className="flex items-center justify-between">
                                            <p className="text-sm font-semibold text-white truncate">
                                                {chatUser?.username || 'Unknown'}
                                            </p>
                                            {convItem?.lastMessageAt && (
                                                <span className="text-[11px] text-slate-500 flex-shrink-0 ml-2">
                                                    {formatTime(convItem.lastMessageAt)}
                                                </span>
                                            )}
                                        </div>
                                        <div className="flex items-center justify-between mt-0.5">
                                            <p className="text-xs text-slate-400 truncate">
                                                {searchMode
                                                    ? online
                                                        ? '🟢 Online'
                                                        : '⚫ Offline'
                                                    : convItem?.lastMessage || 'No messages yet'}
                                            </p>
                                            {convItem &&
                                                (convItem.unreadCount ?? 0) > 0 && (
                                                    <span className="flex-shrink-0 ml-2 min-w-[22px] h-[22px] px-1.5 bg-[#5288c1] rounded-full flex items-center justify-center text-[11px] font-bold text-white">
                                                        {(convItem.unreadCount ?? 0) > 99
                                                            ? '99+'
                                                            : convItem.unreadCount}
                                                    </span>
                                                )}
                                        </div>
                                    </div>
                                </button>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
}
