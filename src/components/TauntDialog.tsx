import React, { useEffect } from 'react';
import { TauntEvent } from '../types/uno';
import { playTauntSound, playChainSound, playDogBarkSound, playJumpInSound } from '../utils/audio';

interface TauntDialogProps {
  taunt: TauntEvent | null;
  onClose?: () => void;
}

export const TauntDialog: React.FC<TauntDialogProps> = ({ taunt, onClose }) => {
  useEffect(() => {
    if (taunt) {
      if (taunt.tier === 'cacota' || taunt.tier === 'regreso_cacota') {
        playChainSound(4);
        playDogBarkSound(3);
      } else if (taunt.tier === 'andale_perro') {
        playDogBarkSound(2);
      } else if (taunt.tier === 'robo_turno') {
        playJumpInSound();
      } else if (taunt.tier === 'intercambio_manos') {
        playJumpInSound();
      } else {
        playTauntSound(taunt.tier);
      }
    }
  }, [taunt?.id]);

  if (!taunt) return null;

  const isCacota = taunt.tier === 'cacota';
  const isAndale = taunt.tier === 'andale_perro';
  const isRobo = taunt.tier === 'robo_turno';
  const isTier3 = taunt.tier === 'tier3';
  const isTier2 = taunt.tier === 'tier2';

  const theme = isCacota
    ? {
        border: 'border-amber-500 shadow-[0_8px_30px_rgba(245,158,11,0.45)]',
        bg: 'bg-gradient-to-r from-amber-950/95 via-stone-900/95 to-amber-950/95',
        badgeBg: 'bg-amber-600 text-white',
        icon: '💩🔥',
        text: 'text-amber-300',
      }
    : isAndale
    ? {
        border: 'border-cyan-400 shadow-[0_8px_30px_rgba(34,211,238,0.4)]',
        bg: 'bg-gradient-to-r from-slate-950/95 via-cyan-950/95 to-slate-950/95',
        badgeBg: 'bg-cyan-500 text-slate-950',
        icon: '🐶🦴',
        text: 'text-cyan-300',
      }
    : isRobo
    ? {
        border: 'border-yellow-400 shadow-[0_8px_30px_rgba(250,204,21,0.5)]',
        bg: 'bg-gradient-to-r from-slate-950/95 via-yellow-950/95 to-slate-950/95',
        badgeBg: 'bg-yellow-400 text-slate-950',
        icon: '⚡',
        text: 'text-yellow-300',
      }
    : isTier3
    ? {
        border: 'border-fuchsia-400 shadow-[0_8px_30px_rgba(217,70,239,0.4)]',
        bg: 'bg-slate-950/95',
        badgeBg: 'bg-fuchsia-600 text-white',
        icon: '🤤💥',
        text: 'text-fuchsia-300',
      }
    : isTier2
    ? {
        border: 'border-amber-400 shadow-[0_8px_25px_rgba(245,158,11,0.35)]',
        bg: 'bg-slate-950/95',
        badgeBg: 'bg-amber-500 text-slate-950',
        icon: '🐶🔥',
        text: 'text-amber-300',
      }
    : {
        border: 'border-red-400 shadow-[0_8px_20px_rgba(239,68,68,0.3)]',
        bg: 'bg-slate-950/95',
        badgeBg: 'bg-red-600 text-white',
        icon: '🦴',
        text: 'text-red-300',
      };

  return (
    <div
      onClick={onClose}
      className="fixed top-12 sm:top-14 left-1/2 -translate-x-1/2 z-50 pointer-events-auto select-none cursor-pointer w-[95vw] max-w-lg transition-all duration-150 animate-scale-in"
      title="Clic para descartar aviso"
    >
      {/* Sleek aesthetic toast pill with full text wrap */}
      <div
        className={`flex items-center gap-3 px-4 py-2.5 rounded-2xl border-2 ${theme.border} ${theme.bg} backdrop-blur-xl shadow-2xl`}
      >
        <span className="text-2xl sm:text-3xl flex-shrink-0 animate-bounce">
          {theme.icon}
        </span>

        <div className="flex items-center text-left leading-snug flex-1 min-w-0 pr-1">
          <span className={`text-xs sm:text-sm md:text-base font-black font-['Outfit'] uppercase tracking-tight whitespace-nowrap ${theme.text}`}>
            {taunt.message}
          </span>
        </div>

        {/* Count badge if applicable */}
        {taunt.count > 0 && (
          <div
            className={`flex-shrink-0 px-2.5 py-0.5 rounded-full text-xs font-black font-mono shadow whitespace-nowrap ${theme.badgeBg}`}
          >
            +{taunt.count}
          </div>
        )}
      </div>
    </div>
  );
};
