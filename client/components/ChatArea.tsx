'use client';

import { useEffect, useRef } from 'react';
import { useChat } from '@/context/ChatContext';
import { useSocket } from '@/context/SocketContext';
import { useAuth } from '@/context/AuthContext';
import MessageBubble from './MessageBubble';
import MessageInput from './MessageInput';

interface DateSeparatorProps {
    date: string;
}

function DateSeparator({ date }: DateSeparatorProps) {
    const d = new Date(date);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    let label: string;
    if (d.toDateString() === today.toDateString()) {
        label = 'Today';
    } else if (d.toDateString() === yesterday.toDateString()) {
        label = 'Yesterday';
    } else {
        label = d.toLocaleDateString([], {
            weekday: 'short',
            month: 'short',
            day: 'numeric',
        });
    }

    return (
        <div className="flex items-center justify-center my-4 opacity-90">
            <span className="px-3 py-1 rounded-full bg-[#182533] text-[12px] text-slate-300 font-medium tracking-wide">
                {label}
            </span>
        </div>
    );
}

function TypingIndicator() {
    return (
        <div className="flex items-center gap-2 px-4 py-2">
            <div className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-2xl bg-[#182533] rounded-bl-sm w-fit">
                <div className="flex gap-1">
                    <span
                        className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce"
                        style={{ animationDelay: '0ms' }}
                    />
                    <span
                        className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce"
                        style={{ animationDelay: '150ms' }}
                    />
                    <span
                        className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce"
                        style={{ animationDelay: '300ms' }}
                    />
                </div>
            </div>
        </div>
    );
}

interface ChatAreaProps {
    onBackClick?: () => void;
}

export default function ChatArea({ onBackClick }: ChatAreaProps) {
    const { selectedUser, messages, typingUsers, loadingMessages, selectUser } =
        useChat();
    const { isUserOnline } = useSocket();
    const { user } = useAuth();
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);

    const isPartnerTyping =
        selectedUser != null && typingUsers.has(selectedUser._id);

    useEffect(() => {
        if (messagesEndRef.current) {
            messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
        }
    }, [messages, isPartnerTyping]);

    if (!selectedUser) {
        return (
            <div className="flex flex-col items-center justify-center h-full bg-slate-950 text-center px-6">
                <div className="w-24 h-24 rounded-full bg-gradient-to-br from-emerald-500/10 to-teal-500/10 flex items-center justify-center mb-6">
                    <svg
                        xmlns="http://www.w3.org/2000/svg"
                        className="w-12 h-12 text-emerald-500/50"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={1.2}
                    >
                        <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                        />
                    </svg>
                </div>
                <h2 className="text-xl font-bold text-white mb-2">Welcome to Chat</h2>
                <p className="text-slate-400 text-sm max-w-xs">
                    Select a conversation or search for a user to start messaging
                </p>
            </div>
        );
    }

    type GroupedItem =
        | { type: 'date'; date: string }
        | { type: 'message'; data: (typeof messages)[number] };

    const groupedMessages: GroupedItem[] = [];
    let lastDate: string | null = null;
    messages.forEach((msg) => {
        const msgDate = new Date(msg.createdAt).toDateString();
        if (msgDate !== lastDate) {
            groupedMessages.push({ type: 'date', date: msg.createdAt });
            lastDate = msgDate;
        }
        groupedMessages.push({ type: 'message', data: msg });
    });

    return (
        <div className="flex flex-col h-full bg-[#0e1621]">
            {/* Chat Header */}
            <div className="flex-shrink-0 flex items-center gap-4 px-5 py-2 bg-[#17212b] border-b border-[#0e1621]">
                <button
                    onClick={() => {
                        selectUser(null);
                        onBackClick?.();
                    }}
                    className="lg:hidden p-2 -ml-2 text-slate-400 hover:text-white hover:bg-[#202b36] rounded-full transition-colors"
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
                            d="M15 19l-7-7 7-7"
                        />
                    </svg>
                </button>

                <div className="relative">
                    <div className="w-10 h-10 rounded-full bg-[#5288c1] flex items-center justify-center text-white font-bold text-sm uppercase">
                        {selectedUser.username?.[0] || '?'}
                    </div>
                </div>
                <div className="flex-1 min-w-0">
                    <h3 className="text-[15px] font-semibold text-white truncate capitalize leading-tight">
                        {selectedUser.username}
                    </h3>
                    <p className="text-[13px] text-[#5288c1] mt-0.5">
                        {isPartnerTyping ? (
                            'typing...'
                        ) : isUserOnline(selectedUser._id) ? (
                            'online'
                        ) : (
                            <span className="text-slate-500">last seen recently</span>
                        )}
                    </p>
                </div>
            </div>

            {/* Messages */}
            <div
                ref={containerRef}
                className="flex-1 overflow-y-auto px-4 py-2 custom-scrollbar"
            >
                {loadingMessages ? (
                    <div className="flex flex-col items-center justify-center h-full">
                        <div className="w-8 h-8 border-3 border-[#5288c1] border-t-transparent rounded-full animate-spin" />
                    </div>
                ) : messages.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full text-center">
                        <div className="px-4 py-1.5 rounded-full bg-black/20">
                            <p className="text-white/70 text-sm font-medium">No messages here yet...</p>
                        </div>
                    </div>
                ) : (
                    <>
                        {groupedMessages.map((item, index) => {
                            if (item.type === 'date') {
                                return <DateSeparator key={`date-${index}`} date={item.date} />;
                            }
                            return (
                                <MessageBubble key={item.data._id || index} message={item.data} />
                            );
                        })}
                        {isPartnerTyping && <TypingIndicator />}
                        <div ref={messagesEndRef} />
                    </>
                )}
            </div>

            <MessageInput />
        </div>
    );
}
