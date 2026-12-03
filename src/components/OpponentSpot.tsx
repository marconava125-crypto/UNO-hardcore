import React from 'react';
import { Player } from '../types/uno';
import { CardView } from './CardView';

interface OpponentSpotProps {
  player: Player;
  isCurrentTurn: boolean;
  position?: 'top' | 'left' | 'right' | 'top-left' | 'top-right';
  relativeSeatLabel?: string;
  onCallOutUno?: (playerId: string) => void;
  canCallOut?: boolean;
}

export const OpponentSpot: React.FC<OpponentSpotProps> = ({
  player,
  isCurrentTurn,
  position,
  relativeSeatLabel,
  onCallOutUno,
  canCallOut = false,
}) => {
  const dummyBackCard = {
    id: 'back',
    color: 'wild' as const,
    type: '0' as const,
    value: 0,
  };

  const cardCount = player.cardCount || player.hand.length;
  const hasOneCard = cardCount === 1;
  const needsUnoCallout = hasOneCard && !player.saidUno;

  return (
    <div
      className={`flex flex-col items-center gap-1.5 transition-all duration-300 select-none ${
        isCurrentTurn ? 'scale-105 z-10' : 'opacity-90 hover:opacity-100'
      }`}
    >
      {/* Relative seat / neighbor badge (e.g. A tu izquierda, Frente a ti) */}
      {relativeSeatLabel && (
        <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider bg-slate-900/80 px-2 py-0.5 rounded-full border border-slate-800">
          {relativeSeatLabel}
        </span>
      )}

      {/* Turn indicator glow ring around avatar */}
      <div className="relative">
        <div
          className={`w-11 h-11 sm:w-14 sm:h-14 rounded-2xl flex items-center justify-center text-xl sm:text-3xl bg-slate-800 border-2 shadow-lg ${
            isCurrentTurn
              ? 'border-amber-400 ring-4 ring-amber-400/50 bg-gradient-to-br from-slate-800 to-amber-950 animate-pulse'
              : 'border-slate-700'
          }`}
        >
          <span>{player.avatar}</span>

          {/* Connection status dot */}
          <span
            className={`absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full border-2 border-slate-900 ${
              player.isConnected ? 'bg-emerald-500' : 'bg-rose-500'
            }`}
            title={player.isConnected ? 'Conectado' : 'Desconectado'}
          />
        </div>

        {/* Turn pill */}
        {isCurrentTurn && (
          <span className="absolute -top-2 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-full bg-amber-400 text-slate-950 font-black text-[10px] uppercase tracking-wider shadow whitespace-nowrap animate-bounce">
            Turno
          </span>
        )}
      </div>

      {/* Name and Trophy wins counter (Prominent, High Contrast, Legible) */}
      <div className="flex flex-col items-center text-center">
        <div className={`flex items-center gap-1.5 px-2 py-0.5 sm:px-3 sm:py-1 rounded-xl shadow-md border max-w-[105px] sm:max-w-[140px] ${
          isCurrentTurn ? 'bg-amber-950/90 border-amber-400/70 text-amber-200' : 'bg-slate-900/90 border-slate-700/80 text-white'
        }`}>
          <span className="font-extrabold text-[11px] sm:text-sm tracking-tight truncate">
            {player.name}
          </span>
          {player.isBot && (
            <span className="px-1 py-0.2 rounded bg-indigo-600/90 text-[8px] sm:text-[9px] font-black text-indigo-100 uppercase shrink-0">
              BOT
            </span>
          )}
        </div>

        {/* Wins Progress Bar to 3 wins */}
        <div className="flex items-center gap-0.5 mt-0.5" title={`${player.wins} de 3 victorias ganadas`}>
          {[1, 2, 3].map((w) => (
            <span
              key={w}
              className={`text-[11px] ${
                player.wins >= w ? 'text-amber-400 scale-110 drop-shadow' : 'text-slate-600 opacity-40'
              }`}
            >
              🏆
            </span>
          ))}
          <span className="text-[10px] font-mono text-slate-400 ml-1">
            ({player.wins}/3)
          </span>
        </div>
      </div>

      {/* Cards stack representation */}
      <div className="relative flex items-center justify-center h-12 w-16">
        {/* Layer representation */}
        <div className="absolute top-0 transform -rotate-12">
          <CardView card={dummyBackCard} showBack size="sm" />
        </div>
        <div className="absolute top-0 transform rotate-6">
          <CardView card={dummyBackCard} showBack size="sm" />
        </div>

        {/* Card count badge */}
        <div className="absolute -bottom-1 z-10 px-2 py-0.5 rounded-full bg-black/90 border border-amber-400/80 text-[11px] font-black font-mono text-amber-300 shadow">
          {cardCount}
        </div>
      </div>

      {/* UNO status / Callout button */}
      {hasOneCard && (
        <div className="mt-1">
          {player.saidUno ? (
            <div className="px-2 py-0.5 rounded-full bg-amber-500 text-slate-950 font-black text-[10px] uppercase tracking-wider animate-pulse shadow">
              ¡DIJO UNO! 📢
            </div>
          ) : needsUnoCallout && canCallOut && onCallOutUno ? (
            <button
              type="button"
              onClick={() => onCallOutUno(player.id)}
              className="px-2.5 py-1.5 rounded-xl bg-gradient-to-r from-red-600 via-rose-600 to-red-700 hover:from-red-500 hover:to-rose-500 text-white font-black text-[11px] uppercase tracking-wider shadow-xl animate-bounce border-2 border-yellow-300 cursor-pointer flex items-center gap-1"
              title="¡Atrapar a este colega por no cantar UNO y darle castigo!"
            >
              <span>🚨</span>
              <span>¡DAR CASTIGO!</span>
            </button>
          ) : (
            <div className="px-2 py-0.5 rounded-full bg-red-900/80 border border-red-500 text-red-300 text-[10px] font-bold">
              1 carta (¡sin UNO!)
            </div>
          )}
        </div>
      )}
    </div>
  );
};
