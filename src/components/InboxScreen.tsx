/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { 
  Search, MoreVertical, Send, Paperclip, Smile, ArrowLeft, Phone, Check, CheckCheck, 
  Clock, MapPin, Sparkles, MessageCircle, MoreHorizontal, Briefcase, CheckCircle, Shirt
} from 'lucide-react';
import { Conversation, Message, Task } from '../types';

interface InboxScreenProps {
  conversations: Conversation[];
  messages: Message[];
  currentUserId: string;
  onSendMessage: (conversationId: string, text: string, senderId?: string) => void;
  onSelectConversation: (conversationId: string) => void;
  selectedConversationId: string | null;
  tasks?: Task[];
  onCompleteTask?: (taskId: string, confirmedBy: 'worker' | 'client') => void;
  currentUserRole?: 'client' | 'worker';
}

export default function InboxScreen({
  conversations,
  messages,
  currentUserId,
  onSendMessage,
  onSelectConversation,
  selectedConversationId,
  tasks = [],
  onCompleteTask,
  currentUserRole = 'client',
}: InboxScreenProps) {
  const [filter, setFilter] = useState<'all' | 'unread' | 'archived'>('all');
  const [inputText, setInputText] = useState('');
  const [partnerTyping, setPartnerTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const activeConversation = conversations.find(c => c.id === selectedConversationId);
  const activeMessages = messages
    .filter(m => m.conversationId === selectedConversationId)
    .sort((a, b) => a.id.localeCompare(b.id));

  // Find associated active task if any
  const conversationTask = tasks.find(task => {
    if (!activeConversation) return false;
    
    // Exact match if the task requestId is part of conversation partnerId
    if (task.requestId && activeConversation.partnerId === task.requestId) {
      return true;
    }
    // Match by names
    const isUserClient = currentUserRole === 'client';
    const clientNameOnTask = task.clientName || '';
    const workerNameOnTask = task.workerName || '';
    
    if (isUserClient) {
      // Current user is client. Partner is worker.
      return workerNameOnTask === activeConversation.partnerName;
    } else {
      // Current user is worker. Partner is client.
      return clientNameOnTask === activeConversation.partnerName;
    }
  });

  // Auto scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeMessages, partnerTyping]);

  // Simulate automated reply when sending a message
  const handleSend = () => {
    if (!inputText.trim() || !selectedConversationId) return;
    onSendMessage(selectedConversationId, inputText);
    setInputText('');

    // Trigger typing simulation
    setPartnerTyping(true);
    setTimeout(() => {
      setPartnerTyping(false);
      const responses = [
        "Perfect, sounds great! I'm on my way now.",
        "Got it! I will arrive in 5 minutes.",
        "Let me know when you reach. See you!",
        "Thanks, see you soon!",
        "Alright, let me know if you need anything else!"
      ];
      const randomResponse = responses[Math.floor(Math.random() * responses.length)];
      onSendMessage(selectedConversationId, randomResponse, activeConversation?.partnerId);
    }, 1500);
  };

  const filteredConversations = conversations.filter(c => {
    if (filter === 'unread') return c.isUnread;
    return true;
  });

  return (
    <div className="bg-white rounded-2xl border border-outline-variant/30 overflow-hidden shadow-md flex h-[calc(100vh-220px)] min-h-[500px] animate-fade-in">
      
      {/* 1. CHAT INDEX SIDEBAR (Hidden on mobile if chat is open) */}
      <div className={`w-full md:w-80 border-r border-outline-variant/30 flex flex-col shrink-0 ${
        selectedConversationId ? 'hidden md:flex' : 'flex'
      }`}>
        <div className="p-4 border-b border-outline-variant/20">
          <h3 className="font-display font-bold text-xl text-on-surface">Messages</h3>
          <p className="text-xs text-brand-secondary mt-0.5">Chat with campus buyers and sellers</p>
          
          {/* Filters/Chips */}
          <div className="flex gap-2 mt-4 overflow-x-auto hide-scrollbar">
            <button
              onClick={() => setFilter('all')}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                filter === 'all'
                  ? 'bg-secondary-container text-on-secondary-container font-bold'
                  : 'bg-brand-bg text-brand-secondary border border-outline-variant/20 hover:bg-surface-container'
              }`}
            >
              All
            </button>
            <button
              onClick={() => setFilter('unread')}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                filter === 'unread'
                  ? 'bg-secondary-container text-on-secondary-container font-bold'
                  : 'bg-brand-bg text-brand-secondary border border-outline-variant/20 hover:bg-surface-container'
              }`}
            >
              Unread
            </button>
          </div>
        </div>

        {/* Conversation List */}
        <div className="flex-grow overflow-y-auto custom-scrollbar divide-y divide-outline-variant/10">
          {filteredConversations.length > 0 ? (
            filteredConversations.map((conv) => (
              <div
                key={conv.id}
                onClick={() => onSelectConversation(conv.id)}
                className={`p-4 flex items-center gap-3 cursor-pointer transition-colors relative hover:bg-brand-bg/50 ${
                  selectedConversationId === conv.id ? 'bg-secondary-container/20' : ''
                }`}
              >
                <div className="relative shrink-0">
                  <img
                    className="w-11 h-11 rounded-full object-cover border border-outline-variant/30"
                    src={conv.partnerAvatar}
                    alt={conv.partnerName}
                  />
                  {conv.online && (
                    <div className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-brand-success rounded-full border-2 border-white" />
                  )}
                </div>

                <div className="flex-grow min-w-0">
                  <div className="flex justify-between items-baseline mb-0.5">
                    <span className="font-semibold text-sm text-on-surface truncate pr-2">
                      {conv.partnerName}
                    </span>
                    <span className="text-[10px] text-brand-secondary font-medium shrink-0">
                      {conv.lastMessageTime}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <p className={`text-xs truncate pr-4 ${conv.isUnread ? 'font-bold text-on-surface' : 'text-brand-secondary'}`}>
                      {conv.lastMessageText}
                    </p>
                    {conv.isUnread && (
                      <span className="w-2 h-2 bg-primary rounded-full shrink-0" />
                    )}
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="p-8 text-center flex flex-col items-center justify-center">
              <MessageCircle className="w-10 h-10 text-outline-variant mb-2" />
              <p className="text-xs font-bold">No chats active</p>
              <p className="text-[11px] text-brand-secondary mt-0.5">When you coordinate deals, your chats will appear here.</p>
            </div>
          )}
        </div>
      </div>

      {/* 2. CHAT DETAIL WINDOW */}
      <div className={`flex-grow flex flex-col bg-brand-bg ${
        selectedConversationId ? 'flex' : 'hidden md:flex items-center justify-center'
      }`}>
        {activeConversation ? (
          <>
            {/* Active Partner Header */}
            <div className="bg-white px-4 md:px-6 h-16 border-b border-outline-variant/20 flex items-center justify-between shrink-0 shadow-sm">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => onSelectConversation('')}
                  className="md:hidden text-brand-secondary hover:text-primary transition-colors p-1"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>

                <div className="relative">
                  <img
                    className="w-10 h-10 rounded-full object-cover border border-outline-variant/30"
                    src={activeConversation.partnerAvatar}
                    alt={activeConversation.partnerName}
                  />
                  {activeConversation.online && (
                    <div className="absolute bottom-0 right-0 w-3 h-3 bg-brand-success rounded-full border-2 border-white" />
                  )}
                </div>

                <div>
                  <h4 className="font-semibold text-sm text-on-surface leading-tight">
                    {activeConversation.partnerName}
                  </h4>
                  <p className="text-[11px] text-brand-secondary">
                    {activeConversation.online ? 'Online' : 'Offline'} • {activeConversation.partnerRole}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <button className="p-2 text-brand-secondary hover:text-primary rounded-full transition-colors">
                  <Phone className="w-4 h-4" />
                </button>
                <button className="p-2 text-brand-secondary hover:text-primary rounded-full transition-colors">
                  <MoreVertical className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Active Task / Gig Status Banner */}
            {conversationTask && (
              <div className="bg-amber-50/75 border-b border-outline-variant/20 px-4 md:px-6 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0 shadow-sm">
                <div className="flex items-start gap-2.5">
                  <div className="bg-primary/10 text-primary p-2 rounded-xl mt-0.5">
                    <Briefcase className="w-4 h-4" />
                  </div>
                  <div>
                    <h5 className="font-bold text-xs text-on-surface flex items-center gap-2">
                      <span>Active Gig: {conversationTask.title}</span>
                      <span className="font-display text-primary font-bold bg-white px-2 py-0.5 rounded-full border border-outline-variant/15">₵{conversationTask.budget}</span>
                    </h5>
                    <div className="flex flex-wrap items-center gap-3 mt-1.5">
                      <span className="text-[10px] text-brand-secondary font-medium flex items-center gap-1">
                        <span className={`w-2 h-2 rounded-full ${conversationTask.workerConfirmed ? 'bg-brand-success' : 'bg-gray-300'}`} />
                        <span>Worker Confirmed: {conversationTask.workerConfirmed ? 'Yes' : 'No'}</span>
                      </span>
                      <span className="text-[10px] text-brand-secondary font-medium flex items-center gap-1">
                        <span className={`w-2 h-2 rounded-full ${conversationTask.clientConfirmed ? 'bg-brand-success' : 'bg-gray-300'}`} />
                        <span>Client Confirmed: {conversationTask.clientConfirmed ? 'Yes' : 'No'}</span>
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {currentUserRole === 'worker' ? (
                    conversationTask.workerConfirmed ? (
                      <span className="text-[11px] text-amber-600 bg-white border border-amber-200 px-3 py-1.5 rounded-xl font-bold flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 animate-spin" />
                        <span>Awaiting Client Approval</span>
                      </span>
                    ) : (
                      <button
                        onClick={() => onCompleteTask?.(conversationTask.id, 'worker')}
                        className="bg-brand-success hover:bg-brand-success-dark text-white px-3.5 py-1.5 rounded-xl text-[11px] font-bold transition-all flex items-center gap-1 active:scale-95 shadow-sm shadow-brand-success/10"
                      >
                        <CheckCircle className="w-3.5 h-3.5" />
                        <span>Mark as Done</span>
                      </button>
                    )
                  ) : (
                    conversationTask.clientConfirmed ? (
                      <span className="text-[11px] text-amber-600 bg-white border border-amber-200 px-3 py-1.5 rounded-xl font-bold flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 animate-spin" />
                        <span>Awaiting Worker Confirmation</span>
                      </span>
                    ) : (
                      <button
                        onClick={() => onCompleteTask?.(conversationTask.id, 'client')}
                        className="bg-primary hover:bg-primary-dark text-white px-3.5 py-1.5 rounded-xl text-[11px] font-bold transition-all flex items-center gap-1 active:scale-95 shadow-sm shadow-primary/10"
                      >
                        <CheckCircle className="w-3.5 h-3.5" />
                        <span>Approve & Pay</span>
                      </button>
                    )
                  )}
                </div>
              </div>
            )}

            {/* Chat Messages Log Area */}
            <div className="flex-grow overflow-y-auto px-4 md:px-6 py-6 flex flex-col gap-4 custom-scrollbar">
              <div className="flex justify-center my-2">
                <span className="bg-white/90 text-brand-secondary font-bold text-[10px] px-3 py-1 rounded-full uppercase tracking-wider shadow-sm border border-outline-variant/10">
                  Today
                </span>
              </div>

              {activeMessages.map((msg) => {
                const isMe = msg.senderId === currentUserId;
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col max-w-[85%] md:max-w-[70%] ${isMe ? 'self-end items-end' : 'items-start'}`}
                  >
                    <div className={`px-4 py-2.5 rounded-2xl text-sm leading-relaxed shadow-sm ${
                      isMe 
                        ? 'bg-primary text-white rounded-tr-sm' 
                        : 'bg-white text-on-surface border border-outline-variant/20 rounded-tl-sm'
                    }`}>
                      <p>{msg.text}</p>
                      
                      {msg.imageUrl && (
                        <div className="mt-2.5 rounded-xl overflow-hidden border border-outline-variant/20">
                          <img
                            src={msg.imageUrl}
                            className="max-h-48 object-cover w-full"
                            alt="Attachment"
                          />
                        </div>
                      )}
                    </div>
                    <span className="mt-1 text-[9px] text-brand-secondary font-medium px-1 flex items-center gap-1">
                      {msg.timestamp}
                      {isMe && <CheckCheck className="w-3.5 h-3.5 text-primary" />}
                    </span>
                  </div>
                );
              })}

              {/* Laundry scheduled widget if Alex Rivera */}
              {activeConversation.partnerId === 'alex_rivera' && (
                <div className="w-full max-w-md bg-secondary-container/50 border border-outline-variant/30 p-4 rounded-xl flex items-center justify-between gap-4 self-center shadow-sm">
                  <div className="flex items-center gap-3">
                    <div className="bg-primary/10 text-primary p-3 rounded-lg shrink-0">
                      <Shirt className="w-5 h-5" />
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold tracking-wider text-brand-secondary">
                        Laundry Pickup Scheduled
                      </span>
                      <h5 className="font-bold text-sm text-on-surface mt-0.5">The Night Market • 7:00 PM</h5>
                    </div>
                  </div>
                  <button className="bg-primary text-white text-[11px] font-bold px-4 py-2 rounded-xl active:scale-95 transition-all">
                    View Order
                  </button>
                </div>
              )}

              {partnerTyping && (
                <div className="flex items-center gap-2 text-brand-secondary text-xs ml-2 italic animate-pulse">
                  <MoreHorizontal className="w-5 h-5 animate-bounce" />
                  <span>{activeConversation.partnerName} is typing...</span>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Bottom Floating Message Input Bar */}
            <div className="bg-white border-t border-outline-variant/30 px-4 py-3 flex items-center gap-2.5 shrink-0 shadow-inner">
              <button className="p-2 text-brand-secondary hover:text-primary hover:bg-brand-bg rounded-full transition-all">
                <Paperclip className="w-5 h-5" />
              </button>
              
              <div className="flex-grow relative flex items-center">
                <input
                  className="w-full bg-brand-bg border border-outline-variant/40 rounded-full py-2.5 pl-5 pr-10 text-sm text-on-surface focus:outline-none focus:ring-1 focus:ring-primary focus:border-transparent transition-all placeholder:text-brand-secondary"
                  placeholder={`Message ${activeConversation.partnerName.split(' ')[0]}...`}
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                  type="text"
                />
                <button className="absolute right-3.5 text-brand-secondary hover:text-primary transition-colors">
                  <Smile className="w-5 h-5" />
                </button>
              </div>

              <button
                onClick={handleSend}
                disabled={!inputText.trim()}
                className="bg-primary hover:bg-primary-dark text-white p-3 rounded-full flex items-center justify-center shadow-md active:scale-90 transition-transform duration-100 disabled:opacity-40 disabled:pointer-events-none"
              >
                <Send className="w-4 h-4 fill-white text-primary" />
              </button>
            </div>
          </>
        ) : (
          /* Empty Chat Area State */
          <div className="flex-grow flex flex-col items-center justify-center p-8 text-center text-brand-secondary">
            <MessageCircle className="w-16 h-16 text-outline-variant mb-3 animate-bounce" />
            <h3 className="font-display font-bold text-lg text-on-surface">Your inbox is clear</h3>
            <p className="text-sm max-w-sm mt-1 leading-relaxed">
              Select any active conversation from the sidebar or request student listings to start coordinating peer services.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
