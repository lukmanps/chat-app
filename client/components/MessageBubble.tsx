'use client';

import { useAuth } from '@/context/AuthContext';
import type { Message as MessageType } from '@/types';

interface MessageBubbleProps {
    message: MessageType;
}

function formatMessageTime(dateString: string): string {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export default function MessageBubble({ message }: MessageBubbleProps) {
    const { user } = useAuth();
    const senderId =
        typeof message.sender === 'object' ? message.sender._id : message.sender;
    const currentUserId = user?._id || user?.id;
    const isMine = senderId === currentUserId;

    return (
        <div className={`flex ${isMine ? 'justify-end' : 'justify-start'} mb-1 group`}>
            <div
                className={`relative max-w-[85%] sm:max-w-[75%] px-3 py-1.5 rounded-2xl transition-colors duration-200 ${isMine
                    ? 'bg-[#2b5278] text-white rounded-br-none'
                    : 'bg-[#182533] text-white rounded-bl-none'
                    }`}
            >
                <div className="flex flex-col">
                    <p className="text-[15px] leading-[1.3] break-words whitespace-pre-wrap">
                        {message.content}
                    </p>
                    <div
                        className="flex items-center gap-1 self-end mt-1 -mb-0.5 ml-4"
                    >
                        <span
                            className={`text-[11px] select-none ${isMine ? 'text-[#7fb3d5]' : 'text-slate-400'
                                }`}
                        >
                            {formatMessageTime(message.createdAt)}
                        </span>
                        {isMine && (
                            <span className="text-[10px]">
                                {message.readAt ? (
                                    <svg
                                        xmlns="http://www.w3.org/2000/svg"
                                        className="w-3.5 h-3.5 text-sky-300"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth={2.5}
                                    >
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            d="M2 12l5 5L18 6M8 12l5 5L24 6"
                                        />
                                    </svg>
                                ) : (
                                    <svg
                                        xmlns="http://www.w3.org/2000/svg"
                                        className="w-3.5 h-3.5 text-[#7fb3d5]"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth={2.5}
                                    >
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            d="M5 13l4 4L19 7"
                                        />
                                    </svg>
                                )}
                            </span>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
