import React, { useEffect, useRef, useState } from 'react';
import { Flame, MessageSquare, Send, X, Sparkles, RotateCcw, AlertCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SIGNATURE_COMBOS } from '../initialData';
import { OrderType } from '../types';

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  isError?: boolean;
}

interface StorefrontChatWidgetProps {
  activeOrderType: OrderType;
  selectedTable?: string;
}

const INITIAL_GREETING: ChatMessage = {
  id: 'welcome',
  role: 'model',
  text: 'আসসালামু আলাইকুম! আমি SNAXXORY Flame AI Assistant 🔥\nখাবার সাজেস্ট করা, কম্বো, দাম, প্রোমো কোড (FLAME10), VIP ফ্রি প্ল্যাটার বা ডেলিভারি নিয়ে যেকোনো প্রশ্ন করতে পারেন — বাংলা অথবা English-এ!'
};

const QUICK_PROMPTS = [
  'Best smoky kabab platter?',
  'Budget meal under ৳200?',
  'আজকের প্রোমো ও ডিসকাউন্ট কী?',
  'VIP ফ্রি প্ল্যাটার কীভাবে পাবো?'
];

export const StorefrontChatWidget: React.FC<StorefrontChatWidgetProps> = ({
  activeOrderType,
  selectedTable
}) => {
  const { menuItems, coupons, settings } = useApp();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([INITIAL_GREETING]);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isSending, isOpen]);

  const sendMessage = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || isSending) return;

    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      text: trimmed
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInput('');
    setIsSending(true);

    try {
      const historyPayload = nextMessages
        .filter(m => m.id !== 'welcome' && !m.isError)
        .slice(-10)
        .map(m => ({ role: m.role, text: m.text }));

      const activePromos = coupons
        .filter(c => c.status === 'Active')
        .map(
          c =>
            `${c.code}: ${c.type === 'percent' ? `${c.value}% off` : `৳${c.value} off`} (min order ৳${c.minimum})`
        )
        .join(' | ');

      const menuSummary = menuItems
        .map(m => `${m.name} (${m.category}) - ৳${m.price}`)
        .join('; ');

      const combosSummary = SIGNATURE_COMBOS.map(
        c => `${c.title} [${c.tag}]: ${c.desc} - ৳${c.price}`
      ).join(' | ');

      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: historyPayload.slice(0, -1),
          context: {
            restaurantName: settings.restaurantName || 'SNAXXORY',
            activeBranch: settings.activeBranch || 'Rupnagar Mirpur Main',
            address: settings.restaurantAddress,
            phone: settings.restaurantPhone,
            banglaQrPhone: settings.banglaQrPhone || settings.restaurantPhone,
            deliveryFee: settings.deliveryFee ?? 50,
            vatPercent: settings.taxRatePercent ?? 0,
            orderType:
              activeOrderType === 'Dine In' && selectedTable
                ? `Dine In (${selectedTable})`
                : activeOrderType,
            promosSummary: activePromos,
            menuSummary,
            combosSummary
          }
        })
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.reply) {
        throw new Error(data.error || `AI সার্ভার থেকে উত্তর পাওয়া যায়নি (${response.status})`);
      }

      setMessages(prev => [
        ...prev,
        {
          id: `m_${Date.now()}`,
          role: 'model',
          text: String(data.reply)
        }
      ]);
    } catch (err) {
      const errMsg =
        err instanceof Error
          ? err.message
          : 'AI চ্যাট সহায়ক এখন সংযোগ করতে পারছে না। অনুগ্রহ করে পরে আবার চেষ্টা করুন।';
      setMessages(prev => [
        ...prev,
        {
          id: `err_${Date.now()}`,
          role: 'model',
          text: errMsg,
          isError: true
        }
      ]);
    } finally {
      setIsSending(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  return (
    <>
      {/* Floating Chat Trigger Button */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label="Open SNAXXORY AI Food Assistant"
          className="fixed bottom-20 md:bottom-6 right-4 sm:right-6 z-40 group flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-gradient-to-r from-orange-600 to-red-600 hover:from-orange-500 hover:to-red-500 text-white font-black text-xs sm:text-sm flame-glow border border-amber-400/40 transition-all"
        >
          <span className="relative flex items-center justify-center w-7 h-7 rounded-xl bg-white/15">
            <Flame className="w-4 h-4 text-amber-300" />
            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-emerald-400 border border-slate-950 animate-pulse" />
          </span>
          <span className="hidden sm:inline">AI Food Guide</span>
          <span className="sm:hidden">AI Helper</span>
          <MessageSquare className="w-4 h-4 opacity-90" />
        </button>
      )}

      {/* AI Assistant Chat Drawer */}
      {isOpen && (
        <div className="fixed bottom-20 md:bottom-6 right-3 sm:right-6 z-50 w-[calc(100vw-1.5rem)] sm:w-96 max-h-[75vh] flex flex-col rounded-3xl bg-slate-900 border border-slate-700 shadow-2xl overflow-hidden">
          {/* Header */}
          <div className="px-4 py-3.5 bg-gradient-to-r from-slate-950 via-slate-900 to-orange-950/60 border-b border-slate-800 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-500 via-orange-600 to-red-600 flex items-center justify-center text-white shadow">
                <Sparkles className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h4 className="text-sm font-black text-white truncate">
                  SNAXXORY AI Food Helper
                </h4>
                <p className="text-[10px] font-bold text-emerald-400 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span>Live Menu, Combos &amp; Order Guide</span>
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setMessages([INITIAL_GREETING])}
                title="Reset chat"
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                title="Close chat"
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Messages Feed */}
          <div className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-[#0f172a]/90">
            {messages.map(msg => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-line ${
                    msg.role === 'user'
                      ? 'bg-gradient-to-r from-orange-600 to-red-600 text-white font-semibold rounded-br-sm'
                      : msg.isError
                      ? 'bg-rose-950/70 border border-rose-500/40 text-rose-200 rounded-bl-sm flex items-start gap-2'
                      : 'bg-slate-800/90 border border-slate-700/80 text-slate-100 rounded-bl-sm'
                  }`}
                >
                  {msg.isError && <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />}
                  <span>{msg.text}</span>
                </div>
              </div>
            ))}

            {isSending && (
              <div className="flex justify-start">
                <div className="rounded-2xl rounded-bl-sm px-4 py-2.5 bg-slate-800/90 border border-slate-700/80 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-amber-400 animate-bounce" />
                  <span className="w-2 h-2 rounded-full bg-orange-400 animate-bounce [animation-delay:150ms]" />
                  <span className="w-2 h-2 rounded-full bg-red-400 animate-bounce [animation-delay:300ms]" />
                </div>
              </div>
            )}

            <div ref={scrollEndRef} />
          </div>

          {/* Quick Prompt Chips */}
          <div className="px-3 py-2 bg-slate-950/80 border-t border-slate-800 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {QUICK_PROMPTS.map(q => (
              <button
                key={q}
                type="button"
                disabled={isSending}
                onClick={() => void sendMessage(q)}
                className="px-2.5 py-1 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[11px] font-bold text-amber-300 whitespace-nowrap shrink-0 transition-colors"
              >
                {q}
              </button>
            ))}
          </div>

          {/* Input Box */}
          <form
            onSubmit={handleSubmit}
            className="p-3 bg-slate-950 border-t border-slate-800 flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={e => setInput(e.target.value)}
              placeholder="খাবার, দাম বা অর্ডার নিয়ে জিজ্ঞেস করুন..."
              disabled={isSending}
              className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-xs font-semibold text-white placeholder:text-slate-500 focus:outline-none focus:border-orange-500"
            />
            <button
              type="submit"
              disabled={!input.trim() || isSending}
              className="p-2.5 rounded-xl bg-gradient-to-r from-orange-600 to-red-600 hover:from-orange-500 hover:to-red-500 disabled:opacity-40 text-white transition-all"
              aria-label="Send message"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </>
  );
};
