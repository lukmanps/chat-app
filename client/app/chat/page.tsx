'use client';

import { useState } from 'react';
import AuthGuard from '@/components/AuthGuard';
import { SocketProvider } from '@/context/SocketContext';
import { ChatProvider } from '@/context/ChatContext';
import Sidebar from '@/components/Sidebar';
import ChatArea from '@/components/ChatArea';
import { useChat } from '@/context/ChatContext';

function ChatLayout() {
    const [showSidebar, setShowSidebar] = useState(true);
    const { selectedUser } = useChat();

    return (
        <div className="flex h-screen bg-[#0e1621] overflow-hidden">
            {/* Sidebar */}
            <div
                className={`${selectedUser && !showSidebar ? 'hidden lg:flex' : 'flex'
                    } w-full lg:w-[380px] xl:w-[420px] flex-shrink-0 flex-col`}
            >
                <Sidebar onMobileClose={() => setShowSidebar(false)} />
            </div>

            {/* Chat Area */}
            <div
                className={`${!selectedUser || showSidebar ? 'hidden lg:flex' : 'flex'
                    } flex-1 flex-col min-w-0`}
            >
                <ChatArea onBackClick={() => setShowSidebar(true)} />
            </div>

            {/* Desktop empty state when no chat selected */}
            {!selectedUser && (
                <div className="hidden lg:flex flex-1 items-center justify-center bg-[#0e1621]">
                    <div className="px-4 py-1.5 rounded-full bg-black/20">
                        <p className="text-white/70 text-sm font-medium">Select a chat to start messaging</p>
                    </div>
                </div>
            )}
        </div>
    );
}

export default function ChatPage() {
    return (
        <AuthGuard>
            <SocketProvider>
                <ChatProvider>
                    <ChatLayout />
                </ChatProvider>
            </SocketProvider>
        </AuthGuard>
    );
}
