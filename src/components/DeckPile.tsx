import React from 'react';
import { CardView } from './CardView';
import { Card } from '../types/uno';

interface DeckPileProps {
  count: number;
  reshuffleCount: number;
  maxReshuffles: number;
  pendingDrawCount: number;
  isMyTurn: boolean;
  onDraw: () => void;
  drawnThisTurn?: number;
}

export const DeckPile: React.FC<DeckPileProps> = ({
  count,
  reshuffleCount,
  maxReshuffles,
  pendingDrawCount,
  isMyTurn,
  onDraw,
  drawnThisTurn = 0,
}) => {
  const reshufflesLeft = Math.max(0, maxReshuffles - reshuffleCount);
  const isChainUnderway = pendingDrawCount > 0;

  const dummyCard: Card = {
    id: 'deck_back',
    color: 'wild',
    type: '0',
    value: 0,
  };

  return (
    <div className="flex flex-col items-center gap-1.5 select-none">
      {/* Reshuffle limits badge (Rule 6: max 2 revueltas) */}
      <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-900/95 border border-slate-700/80 text-[10px] sm:text-[11px] text-slate-300 shadow whitespace-nowrap">
        <span className="text-amber-400">🔄</span>
        <span className="font-semibold">Revueltas:</span>
        <span
          className={`font-black ${
            reshufflesLeft === 0 ? 'text-red-400 animate-pulse' : 'text-emerald-400'
          }`}
        >
          {reshufflesLeft}/{maxReshuffles}
        </span>
      </div>

      {/* 3D Physical Stack of Cards */}
      <div className="relative group">
        {/* Physical stack layer 3 (Bottom) */}
        <div className="absolute top-1.5 left-1 w-14 h-20 sm:w-16 sm:h-22 rounded-lg bg-slate-900 border-r border-b border-stone-300/80 shadow-[0_4px_10px_rgba(0,0,0,0.9)] transform rotate-3" />
        {/* Physical stack layer 2 (Middle) */}
        <div className="absolute top-1 left-0.5 w-14 h-20 sm:w-16 sm:h-22 rounded-lg bg-slate-900 border-r border-b border-stone-200/90 shadow-[0_2px_8px_rgba(0,0,0,0.8)] transform -rotate-1.5" />

        {/* Top Deck Card */}
        <div
          onClick={onDraw}
          className="relative transition-all duration-200 cursor-pointer hover:scale-105 active:scale-95 hover:-translate-y-1"
          title={isMyTurn ? 'Robar carta del mazo (tu turno)' : 'Robar carta fuera de tu turno'}
        >
          <div className="rounded-lg shadow-xl drop-shadow-[0_8px_16px_rgba(0,0,0,0.95)]">
            <CardView card={dummyCard} showBack size="table" />
          </div>

          {/* Cards left badge */}
          <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 px-2 py-0.2 rounded-full bg-black/95 border border-amber-400/80 text-[9px] sm:text-[10px] font-mono font-black text-amber-300 shadow-lg whitespace-nowrap flex items-center gap-0.5">
            <span>🃏</span>
            <span>{count}</span>
          </div>

          {/* Draw glow if it's player's turn */}
          {isMyTurn && (
            <div className="absolute -inset-1 rounded-xl border-2 border-amber-300 ring-2 ring-amber-400/50 shadow-[0_0_15px_rgba(250,204,21,0.6)] animate-pulse pointer-events-none" />
          )}
        </div>
      </div>

      {/* Interactive button under deck */}
      <div className="flex flex-col items-center gap-0.5 mt-0.5">
        {isMyTurn ? (
          <button
            type="button"
            onClick={onDraw}
            className={`px-2.5 py-1 rounded-lg font-black text-[10px] sm:text-[11px] uppercase tracking-wider shadow-lg transition-all flex items-center gap-1 cursor-pointer whitespace-nowrap ${
              isChainUnderway
                ? 'bg-gradient-to-r from-red-600 via-rose-600 to-amber-600 text-white animate-pulse border border-red-300 hover:scale-105'
                : 'bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 hover:brightness-110 text-slate-950 shadow-[0_0_12px_rgba(250,204,21,0.6)] border border-yellow-200 hover:scale-105 active:scale-95'
            }`}
            title="Comer carta del mazo"
          >
            <span>{isChainUnderway ? '💀' : '🃏'}</span>
            <span>
              {isChainUnderway
                ? `+${pendingDrawCount} Comer`
                : drawnThisTurn > 0
                ? 'Comer otra'
                : 'Comer carta'}
            </span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onDraw}
            className="px-2 py-0.5 rounded-lg bg-gradient-to-r from-amber-400 via-orange-400 to-amber-500 hover:brightness-110 text-slate-950 font-black text-[9px] sm:text-[10px] uppercase tracking-wider shadow border border-yellow-200 hover:scale-105 active:scale-95 transition-all cursor-pointer flex items-center gap-1 whitespace-nowrap"
            title="Comer carta del mazo fuera de tu turno"
          >
            <span>🃏</span>
            <span>Comer</span>
          </button>
        )}
      </div>
    </div>
  );
};
