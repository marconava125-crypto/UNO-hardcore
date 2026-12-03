import React, { useState, useRef, useEffect } from 'react';
import { ChatMessage } from '../types/uno';

interface OfficeChatProps {
  messages: ChatMessage[];
  onSendMessage: (text: string) => void;
  isOpen: boolean;
  onToggle: () => void;
}

const QUICK_TAUNTS = [
  '¡Come perro! 🦴',
  '¡No llenas perrita! 🐶',
  '¡QUE GOLOSA! 🤤',
  'Reunión que pudo ser mail ✉️',
  '¿Quién pidió factura? 🧾',
  'Eso no viene en mi contrato 📋',
  '¡Reportado a RH! 🛑',
  '¡Tómate esa +16! 💥',
  '¡Atrapado sin UNO! 🚨',
  '¿Quién coopera pal pastel? 🎂',
];

export const OfficeChat: React.FC<OfficeChatProps> = ({
  messages,
  onSendMessage,
  isOpen,
  onToggle,
}) => {
  const [inputText, setInputText] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll when chat is open
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages.length, isOpen]);

  const handleSend = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!inputText.trim()) return;
    onSendMessage(inputText.trim());
    setInputText('');
  };

  const handleQuickSend = (text: string) => {
    onSendMessage(text);
  };

  return (
    <>
      {/* Chat Modal Drawer with Backdrop (Clean, accessible, does not mess with layout) */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-end p-2 sm:p-4 bg-black/40 backdrop-blur-xs select-none">
          {/* Backdrop dismiss */}
          <div className="absolute inset-0" onClick={onToggle} />

          {/* Drawer Box */}
          <div className="relative w-full max-w-sm sm:max-w-md max-h-[85vh] flex flex-col rounded-3xl bg-slate-900/98 border-2 border-amber-500/80 shadow-[0_0_50px_rgba(0,0,0,0.9)] backdrop-blur-xl overflow-hidden animate-scale-in z-10">
            {/* Header */}
            <div className="px-4 py-3 bg-slate-800/95 border-b border-slate-700 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-xl">☕</span>
                <div>
                  <h4 className="font-black text-amber-400 text-sm leading-none">
                    Canal #Chismes-De-Mesa
                  </h4>
                  <span className="text-[10px] text-slate-400">Pique laboral en vivo ({messages.length} mensajes)</span>
                </div>
              </div>
              <button
                type="button"
                onClick={onToggle}
                className="w-7 h-7 rounded-xl bg-slate-700/80 hover:bg-slate-600 text-slate-200 hover:text-white flex items-center justify-center text-xs font-bold transition-colors cursor-pointer"
                title="Cerrar chat"
              >
                ✕
              </button>
            </div>

            {/* Quick Taunt Badges */}
            <div className="p-2 bg-slate-950/80 border-b border-slate-800 flex gap-1.5 overflow-x-auto scrollbar-none">
              {QUICK_TAUNTS.map((taunt, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => handleQuickSend(taunt)}
                  className="whitespace-nowrap px-2.5 py-1 rounded-xl bg-slate-800 hover:bg-amber-500/20 hover:text-amber-300 border border-slate-700 text-[11px] text-slate-300 font-semibold transition-all hover:scale-105 active:scale-95 cursor-pointer"
                >
                  {taunt}
                </button>
              ))}
            </div>

            {/* Message List */}
            <div className="flex-1 p-3.5 overflow-y-auto space-y-2.5 max-h-[50vh] text-xs scrollbar-thin">
              {messages.length === 0 ? (
                <div className="text-center text-slate-500 text-xs py-10">
                  <span className="text-2xl block mb-2">🤫</span>
                  Silencio en el cubículo... ¡Lanza la primera burla a los colegas!
                </div>
              ) : (
                messages.map((m) => (
                  <div key={m.id} className="flex items-start gap-2.5">
                    <span className="text-xl flex-shrink-0">{m.senderAvatar}</span>
                    <div className="flex flex-col text-left">
                      <span className="font-bold text-[10px] text-amber-400 leading-none mb-0.5">
                        {m.senderName}
                      </span>
                      <div className="px-3 py-1.5 rounded-2xl bg-slate-800 border border-slate-700 text-slate-100 text-xs shadow-sm">
                        {m.text}
                      </div>
                    </div>
                  </div>
                ))
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input Form */}
            <form onSubmit={handleSend} className="p-3 bg-slate-800/95 border-t border-slate-700 flex gap-2">
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder="Tira veneno al compañero..."
                maxLength={120}
                className="flex-1 px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-slate-100 text-xs focus:outline-none focus:border-amber-400 font-semibold"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 hover:brightness-110 active:scale-95 text-slate-950 font-black text-xs cursor-pointer transition-all shadow"
              >
                Enviar
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
};
