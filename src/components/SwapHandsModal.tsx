import React from 'react';
import { Player } from '../types/uno';

interface SwapHandsModalProps {
  isOpen: boolean;
  opponents: Player[];
  onSelectPlayer: (targetPlayerId: string) => void;
  onCancel: () => void;
}

export const SwapHandsModal: React.FC<SwapHandsModalProps> = ({
  isOpen,
  opponents,
  onSelectPlayer,
  onCancel,
}) => {
  if (!isOpen) return null;

  // Find opponent with the fewest cards to visually guide the player
  const lowestCardCount = opponents.length > 0
    ? Math.min(...opponents.map((o) => o.cardCount || o.hand.length))
    : 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md select-none animate-fade-in">
      <div className="relative w-full max-w-md rounded-3xl bg-slate-900 border-2 border-purple-500/80 p-5 sm:p-6 text-center shadow-[0_0_50px_rgba(168,85,247,0.35)] animate-scale-in">
        {/* Animated Handshake Icon */}
        <div className="w-16 h-16 mx-auto mb-3 rounded-2xl bg-purple-950/80 border border-purple-400 flex items-center justify-center text-3xl shadow-lg">
          🤝
        </div>

        <h3 className="text-xl sm:text-2xl font-black text-purple-300 uppercase tracking-tight font-['Outfit']">
          ¡CARTA DE TRUEQUE!
        </h3>
        <p className="text-xs sm:text-sm text-slate-300 mt-1 mb-4">
          Selecciona al jugador con quien vas a <strong>intercambiar todo tu mazo</strong>.
          <br />
          <span className="text-amber-400 font-semibold text-[11px] sm:text-xs">
            (El color activo en la mesa se queda exactamente igual)
          </span>
        </p>

        {/* List of opponents to pick */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-64 overflow-y-auto pr-1">
          {opponents.map((opp) => {
            const count = opp.cardCount || opp.hand.length;
            const isLowest = count === lowestCardCount;

            return (
              <button
                key={opp.id}
                type="button"
                onClick={() => onSelectPlayer(opp.id)}
                className={`relative p-3 rounded-2xl border flex items-center gap-3 transition-all cursor-pointer group text-left ${
                  isLowest
                    ? 'bg-gradient-to-r from-purple-950/90 to-amber-950/60 border-amber-400/80 hover:border-amber-300 ring-2 ring-amber-400/40 hover:scale-[1.02]'
                    : 'bg-slate-800/80 border-slate-700 hover:border-purple-400 hover:bg-slate-800'
                }`}
              >
                {/* Lowest cards recommendation badge */}
                {isLowest && (
                  <span className="absolute -top-2 right-2 px-1.5 py-0.2 rounded-full bg-amber-400 text-slate-950 text-[8px] font-black uppercase tracking-wider shadow">
                    ⭐ Menos cartas
                  </span>
                )}

                <span className="text-3xl shrink-0 group-hover:scale-110 transition-transform">
                  {opp.avatar}
                </span>

                <div className="flex flex-col min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 truncate">
                    <span className="font-extrabold text-sm text-white truncate">
                      {opp.name}
                    </span>
                    {opp.isBot && (
                      <span className="px-1 py-0.2 rounded bg-indigo-600/80 text-[8px] font-black text-indigo-100 uppercase">
                        BOT
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 text-xs mt-0.5">
                    <span className="font-mono font-bold text-amber-300 bg-black/40 px-1.5 py-0.5 rounded">
                      {count} {count === 1 ? 'carta' : 'cartas'}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      🏆 {opp.wins}/3
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Cancel Button */}
        <button
          type="button"
          onClick={onCancel}
          className="mt-5 w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer"
        >
          Cancelar
        </button>
      </div>
    </div>
  );
};
