'use client';

import { useState, useRef, type FormEvent, type ChangeEvent, type KeyboardEvent } from 'react';
import { useChat } from '@/context/ChatContext';

export default function MessageInput() {
    const [message, setMessage] = useState('');
    const [sending, setSending] = useState(false);
    const { sendMessage, selectedUser, handleTyping } = useChat();
    const inputRef = useRef<HTMLTextAreaElement>(null);

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        if (!message.trim() || sending || !selectedUser) return;

        setSending(true);
        try {
            await sendMessage(message);
            setMessage('');
        } catch (err) {
            console.error('Failed to send:', (err as Error).message);
        } finally {
            setSending(false);
            inputRef.current?.focus();
        }
    };

    const handleChange = (e: ChangeEvent<HTMLTextAreaElement>) => {
        setMessage(e.target.value);
        handleTyping();
    };

    const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSubmit(e);
        }
    };

    return (
        <form
            onSubmit={handleSubmit}
            className="flex-shrink-0 px-4 py-3 bg-[#17212b] border-t border-[#0e1621]"
        >
            <div className="flex items-end gap-2">
                <div className="flex-1 relative">
                    <textarea
                        ref={inputRef}
                        value={message}
                        onChange={handleChange}
                        onKeyDown={handleKeyDown}
                        placeholder={
                            selectedUser
                                ? 'Type a message...'
                                : 'Select a user to start chatting'
                        }
                        disabled={!selectedUser}
                        rows={1}
                        className="w-full px-5 py-3 bg-[#242f3d] border-none rounded-[20px] text-sm text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-[#5288c1] resize-none transition-all duration-200 disabled:opacity-40 disabled:cursor-not-allowed"
                        style={{ maxHeight: '120px' }}
                        onInput={(e) => {
                            const target = e.target as HTMLTextAreaElement;
                            target.style.height = 'auto';
                            target.style.height = Math.min(target.scrollHeight, 120) + 'px';
                        }}
                    />
                </div>
                <button
                    type="submit"
                    disabled={!message.trim() || sending || !selectedUser}
                    className="flex-shrink-0 w-[46px] h-[46px] rounded-full bg-[#5288c1] hover:bg-[#437eb9] text-white flex items-center justify-center transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-[#5288c1] active:scale-95 ml-1"
                >
                    {sending ? (
                        <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    ) : (
                        <svg
                            xmlns="http://www.w3.org/2000/svg"
                            className="w-5 h-5"
                            viewBox="0 0 24 24"
                            fill="currentColor"
                        >
                            <path d="M3.478 2.405a.75.75 0 00-.926.94l2.432 7.905H13.5a.75.75 0 010 1.5H4.984l-2.432 7.905a.75.75 0 00.926.94 60.519 60.519 0 0018.445-8.986.75.75 0 000-1.218A60.517 60.517 0 003.478 2.405z" />
                        </svg>
                    )}
                </button>
            </div>
        </form>
    );
}
