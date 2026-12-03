import React from 'react';
import { CardView } from './CardView';
import { Card, CardColor } from '../types/uno';

interface DiscardPileProps {
  topCard: Card;
  currentColor: CardColor;
  pendingDrawCount: number;
  direction: 1 | -1;
  count: number;
}

const COLOR_NAMES_ES: Record<CardColor, { label: string; badge: string; border: string }> = {
  red: { label: 'Rojo', badge: 'bg-[#d7262a] text-white', border: 'border-red-400 shadow-red-500/40' },
  blue: { label: 'Azul', badge: 'bg-[#0062b8] text-white', border: 'border-blue-400 shadow-blue-500/40' },
  green: { label: 'Verde', badge: 'bg-[#2f9e41] text-white', border: 'border-emerald-400 shadow-emerald-500/40' },
  yellow: { label: 'Amarillo', badge: 'bg-[#ffd400] text-slate-950 font-black', border: 'border-amber-300 shadow-amber-400/40' },
  wild: { label: 'Comodín', badge: 'bg-zinc-800 text-white', border: 'border-zinc-500 shadow-purple-500/40' },
};

export const DiscardPile: React.FC<DiscardPileProps> = ({
  topCard,
  currentColor,
  pendingDrawCount,
  direction,
  count,
}) => {
  const colorInfo = COLOR_NAMES_ES[currentColor] || COLOR_NAMES_ES.red;

  return (
    <div className="flex flex-col items-center gap-1.5 select-none">
      {/* Current Active Color Casino Chip */}
      <div className="flex items-center gap-1">
        <div
          className={`flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] sm:text-[11px] font-black shadow-md border transition-all duration-300 whitespace-nowrap ${colorInfo.badge} ${colorInfo.border}`}
        >
          <span className="w-2 h-2 rounded-full bg-white animate-pulse shadow-[0_0_6px_white]" />
          <span className="tracking-wide uppercase font-black">{colorInfo.label}</span>
        </div>
      </div>

      {/* Discard Stack with visual depth & physical tilt */}
      <div className="relative">
        {/* Layer under-card for depth */}
        <div className="absolute top-1 -left-1 w-14 h-20 sm:w-16 sm:h-22 rounded-lg bg-slate-900/90 border border-slate-700/80 shadow-[0_2px_8px_rgba(0,0,0,0.8)] transform -rotate-6 pointer-events-none" />

        {/* Current Top Card with drop-shadow onto felt */}
        <div className="relative transform rotate-2 transition-transform duration-300 hover:rotate-0">
          <div className="rounded-lg shadow-xl drop-shadow-[0_8px_16px_rgba(0,0,0,0.95)]">
            <CardView card={topCard} size="table" />
          </div>

          {/* Cards count in discard */}
          <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 px-2 py-0.2 rounded-full bg-black/95 border border-slate-600/80 text-[9px] sm:text-[10px] font-mono text-slate-300 shadow-lg whitespace-nowrap flex items-center gap-0.5">
            <span className="text-[9px]">📥</span>
            <span>{count}</span>
          </div>
        </div>

        {/* Chain Accumulator Fire Badge (High-voltage arcade style) */}
        {pendingDrawCount > 0 && (
          <div className="absolute -top-3 -right-3 z-20 flex flex-col items-center animate-bounce">
            <span className="relative flex h-7 w-7 items-center justify-center">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-80"></span>
              <span className="relative inline-flex rounded-full h-7 w-7 bg-gradient-to-br from-red-500 via-rose-600 to-red-700 border-2 border-yellow-300 items-center justify-center font-black text-white text-[10px] shadow-xl">
                +{pendingDrawCount}
              </span>
            </span>
            <span className="text-[8px] font-black uppercase text-yellow-300 bg-black/95 px-1 py-0.2 rounded border border-amber-400 shadow mt-0.5 whitespace-nowrap tracking-wider">
              🔥 ¡CADENA!
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
