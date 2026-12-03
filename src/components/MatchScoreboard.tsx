import React, { useEffect } from 'react';
import confetti from 'canvas-confetti';
import { Player, GameStatus } from '../types/uno';
import { playVictorySound } from '../utils/audio';

interface MatchScoreboardProps {
  players: Player[];
  status: GameStatus;
  roundNumber: number;
  matchWinnerId: string | null;
  roundWinnerId: string | null;
  onNextRound?: () => void;
  onResetMatch?: () => void;
  isHost: boolean;
}

export const MatchScoreboard: React.FC<MatchScoreboardProps> = ({
  players,
  status,
  roundNumber,
  matchWinnerId,
  roundWinnerId,
  onNextRound,
  onResetMatch,
  isHost,
}) => {
  const isMatchEnded = status === 'match_ended';
  const isRoundEnded = status === 'round_ended';

  const matchWinner = players.find((p) => p.id === matchWinnerId);
  const roundWinner = players.find((p) => p.id === roundWinnerId);

  useEffect(() => {
    if (isMatchEnded || isRoundEnded) {
      playVictorySound();
      confetti({
        particleCount: isMatchEnded ? 150 : 80,
        spread: 80,
        origin: { y: 0.6 },
      });
    }
  }, [isMatchEnded, isRoundEnded, matchWinnerId, roundWinnerId]);

  if (!isMatchEnded && !isRoundEnded) return null;

  // Sorted players by wins descending
  const rankedPlayers = [...players].sort((a, b) => b.wins - a.wins);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md select-none animate-fade-in">
      <div className="relative w-full max-w-lg rounded-3xl bg-slate-900 border-4 border-amber-500/80 p-6 sm:p-8 text-center shadow-[0_0_60px_rgba(245,158,11,0.4)] animate-scale-in">
        {/* Header Badge */}
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-amber-500/20 border border-amber-400 text-amber-300 font-black text-xs uppercase tracking-widest mb-3">
          <span>🏆 TORNEO DE OFICINA A 3 VICTORIAS</span>
        </div>

        {/* Title */}
        <h2 className="text-3xl sm:text-4xl font-black text-white font-['Outfit']">
          {isMatchEnded ? (
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-500">
              ¡CAMPEÓN SUPREMO! 👑
            </span>
          ) : (
            <span>¡Fin de la Ronda {roundNumber}! 🎉</span>
          )}
        </h2>

        {/* Winner Highlight Box */}
        <div className="my-5 p-4 rounded-2xl bg-gradient-to-br from-slate-800 to-slate-900 border-2 border-amber-400/60 shadow-inner flex flex-col items-center">
          <span className="text-5xl sm:text-6xl mb-2 animate-bounce">
            {isMatchEnded ? matchWinner?.avatar || '👑' : roundWinner?.avatar || '🎉'}
          </span>
          <div className="text-xl sm:text-2xl font-black text-amber-400">
            {isMatchEnded ? matchWinner?.name : roundWinner?.name}
          </div>
          <p className="text-xs text-slate-300 mt-1">
            {isMatchEnded
              ? 'Consiguió 3 victorias y se coronó rey/reina de la oficina.'
              : `Se lleva esta ronda. Total de victorias: ${(roundWinner?.wins || 0)}/3.`}
          </p>
        </div>

        {/* Leaderboard Table */}
        <div className="space-y-2 mb-6 text-left">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-2 flex justify-between">
            <span>Colega</span>
            <span>Victorias (Objetivo: 3)</span>
          </div>

          {rankedPlayers.map((p, idx) => (
            <div
              key={p.id}
              className={`flex items-center justify-between p-2.5 rounded-xl border ${
                p.id === matchWinnerId || p.id === roundWinnerId
                  ? 'bg-amber-500/15 border-amber-400'
                  : 'bg-slate-800/80 border-slate-700'
              }`}
            >
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-bold text-slate-400 w-4">
                  #{idx + 1}
                </span>
                <span className="text-xl">{p.avatar}</span>
                <span className="font-bold text-xs sm:text-sm text-slate-200">
                  {p.name}
                </span>
                {p.isBot && (
                  <span className="text-[9px] px-1 py-0.5 rounded bg-slate-700 text-slate-300">
                    BOT
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1">
                {[1, 2, 3].map((w) => (
                  <span
                    key={w}
                    className={`text-sm ${
                      p.wins >= w ? 'text-amber-400 scale-110 drop-shadow' : 'text-slate-600 opacity-30'
                    }`}
                  >
                    🏆
                  </span>
                ))}
                <span className="font-mono font-black text-xs text-amber-400 ml-1">
                  {p.wins}/3
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          {isRoundEnded && isHost && onNextRound && (
            <button
              type="button"
              onClick={onNextRound}
              className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 font-black text-sm uppercase tracking-wider shadow-lg hover:scale-105 active:scale-95 transition-all cursor-pointer"
            >
              Siguiente Ronda ➔
            </button>
          )}

          {isRoundEnded && !isHost && (
            <div className="text-xs text-slate-400 animate-pulse">
              Esperando a que el anfitrión inicie la siguiente ronda...
            </div>
          )}

          {isMatchEnded && isHost && onResetMatch && (
            <button
              type="button"
              onClick={onResetMatch}
              className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 text-white font-black text-sm uppercase tracking-wider shadow-lg hover:scale-105 active:scale-95 transition-all cursor-pointer"
            >
              Nuevo Torneo (Reiniciar Victorias) 🔄
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
