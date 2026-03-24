'use client';
import { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import DashboardLayout from '@/components/DashboardLayout';
import { useAuth } from '@/lib/auth';
import { getConversations, getMessages } from '@/lib/api';
import { io as socketIO, Socket } from 'socket.io-client';

export default function ChatPage() {
  const { user, token } = useAuth();
  const [conversations, setConversations] = useState<any[]>([]);
  const [activeChat, setActiveChat] = useState<string | null>(null);
  const [activeChatPartner, setActiveChatPartner] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [socket, setSocket] = useState<Socket | null>(null);
  const [typing, setTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    loadConversations();
    const s = socketIO(process.env.NEXT_PUBLIC_WS_URL || 'http://localhost:5000', {
      auth: { token }
    });
    setSocket(s);
    return () => { s.disconnect(); };
  }, []);

  useEffect(() => {
    if (!socket) return;
    socket.on('chat:receive_message', (msg: any) => {
      setMessages(prev => [...prev, msg]);
      scrollToBottom();
    });
    socket.on('chat:typing', () => setTyping(true));
    socket.on('chat:stop_typing', () => setTyping(false));
    return () => {
      socket.off('chat:receive_message');
      socket.off('chat:typing');
      socket.off('chat:stop_typing');
    };
  }, [socket]);

  useEffect(() => { scrollToBottom(); }, [messages]);

  const scrollToBottom = () => {
    setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
  };

  const loadConversations = async () => {
    try {
      const res = await getConversations();
      setConversations(res.data.data.conversations);
    } catch (err) {}
  };

  const openChat = async (bookingId: string, partner: any) => {
    setActiveChat(bookingId);
    setActiveChatPartner(partner);
    try {
      const res = await getMessages(bookingId);
      setMessages(res.data.data.messages);
      socket?.emit('chat:join_room', bookingId);
    } catch (err) {}
  };

  const sendMessage = () => {
    if (!newMessage.trim() || !activeChat || !activeChatPartner) return;
    socket?.emit('chat:send_message', {
      receiverId: activeChatPartner._id,
      bookingId: activeChat,
      content: newMessage
    });
    setNewMessage('');
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); }
  };

  return (
    <DashboardLayout>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="h-[calc(100vh-8rem)]">
        <h1 className="text-2xl font-black mb-4">MESSAGES</h1>
        <div className="flex h-[calc(100%-3rem)]" style={{ background: 'var(--navy-light)', border: '1px solid var(--border)' }}>
          {/* Conversation List */}
          <div className="w-72 flex-shrink-0" style={{ borderRight: '1px solid var(--border)' }}>
            <div className="p-3" style={{ borderBottom: '1px solid var(--border)' }}>
              <span className="text-xs font-bold" style={{ color: 'var(--text-muted)' }}>CONVERSATIONS</span>
            </div>
            <div className="overflow-y-auto h-full">
              {conversations.length === 0 ? (
                <div className="p-4 text-center text-xs" style={{ color: 'var(--text-muted)' }}>No conversations yet. Book a container to start chatting.</div>
              ) : (
                conversations.map((conv: any) => (
                  <div key={conv._id}
                    onClick={() => openChat(conv.booking, conv.partner)}
                    className="p-3 cursor-pointer transition hover:bg-white/[0.02]"
                    style={{
                      background: activeChat === conv.booking ? 'rgba(255,107,0,0.05)' : 'transparent',
                      borderBottom: '1px solid var(--border)',
                      borderLeft: activeChat === conv.booking ? '2px solid var(--orange)' : '2px solid transparent'
                    }}>
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 flex items-center justify-center text-xs font-bold flex-shrink-0" style={{ background: 'var(--steel)' }}>
                        {conv.partner?.name?.charAt(0)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium truncate">{conv.partner?.name}</p>
                        <p className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>{conv.lastMessage}</p>
                      </div>
                      {conv.unreadCount > 0 && (
                        <span className="w-5 h-5 flex items-center justify-center text-[10px] font-bold" style={{ background: 'var(--orange)', color: 'white' }}>{conv.unreadCount}</span>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Chat Area */}
          <div className="flex-1 flex flex-col">
            {activeChat ? (
              <>
                {/* Chat header */}
                <div className="p-3 flex items-center gap-3" style={{ borderBottom: '1px solid var(--border)' }}>
                  <div className="w-8 h-8 flex items-center justify-center text-sm font-bold" style={{ background: 'var(--steel)' }}>
                    {activeChatPartner?.name?.charAt(0)}
                  </div>
                  <div>
                    <p className="font-medium text-sm">{activeChatPartner?.name}</p>
                    <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{activeChatPartner?.role?.toUpperCase()}</p>
                  </div>
                </div>

                {/* Messages */}
                <div className="flex-1 overflow-y-auto p-4 space-y-3">
                  {messages.map((msg: any, i: number) => {
                    const isMine = msg.sender?._id === user?._id || msg.sender === user?._id;
                    return (
                      <div key={msg._id || i} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                        <div className="max-w-[70%] p-3" style={{
                          background: isMine ? 'rgba(255,107,0,0.15)' : 'var(--navy-dark)',
                          border: `1px solid ${isMine ? 'rgba(255,107,0,0.3)' : 'var(--border)'}`,
                        }}>
                          <p className="text-sm">{msg.content}</p>
                          <p className="text-[10px] mt-1" style={{ color: 'var(--text-muted)' }}>
                            {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                  {typing && (
                    <div className="flex justify-start">
                      <span className="text-xs pulse-live" style={{ color: 'var(--text-muted)' }}>typing...</span>
                    </div>
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {/* Input */}
                <div className="p-3 flex gap-2" style={{ borderTop: '1px solid var(--border)' }}>
                  <input className="input-field flex-1" value={newMessage} onChange={e => setNewMessage(e.target.value)}
                    onKeyDown={handleKeyDown} placeholder="Type a message..." />
                  <button onClick={sendMessage} className="btn-primary px-6 py-2">SEND</button>
                </div>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center" style={{ color: 'var(--text-muted)' }}>
                <div className="text-center">
                  <p className="text-3xl mb-2">💬</p>
                  <p>Select a conversation to start chatting</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </motion.div>
    </DashboardLayout>
  );
}
