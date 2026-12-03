import React, { useEffect } from 'react';
import { TauntEvent } from '../types/uno';
import { playTauntSound, playChainSound, playDogBarkSound, playJumpInSound, playCardSound } from '../utils/audio';

interface TableCenterEventProps {
  taunt: TauntEvent | null;
  onDismiss?: () => void;
}

export const TableCenterEvent: React.FC<TableCenterEventProps> = ({
  taunt,
  onDismiss,
}) => {
  useEffect(() => {
    if (!taunt) return;

    if (taunt.tier === 'cacota') {
      playChainSound(4);
      playDogBarkSound(3);
    } else if (taunt.tier === 'regreso_cacota') {
      playChainSound(4);
      playDogBarkSound(2);
    } else if (taunt.tier === 'intercambio_manos') {
      playCardSound();
    } else if (taunt.tier === 'andale_perro') {
      playDogBarkSound(2);
    } else if (taunt.tier === 'robo_turno') {
      playJumpInSound();
    } else {
      playTauntSound(taunt.tier);
    }

    const timer = setTimeout(() => {
      onDismiss?.();
    }, 4500);

    return () => clearTimeout(timer);
  }, [taunt?.id, onDismiss]);

  // If there's no active taunt/punishment, don't render anything
  if (!taunt) {
    return null;
  }

  const isRegresoCacota = taunt.tier === 'regreso_cacota';
  const isIntercambioManos = taunt.tier === 'intercambio_manos';
  const isCacota = taunt.tier === 'cacota';
  const isAndale = taunt.tier === 'andale_perro';
  const isRobo = taunt.tier === 'robo_turno';
  const isTier3 = taunt.tier === 'tier3';
  const isTier2 = taunt.tier === 'tier2';

  const style = isRegresoCacota
    ? {
        border: 'border-emerald-400 shadow-[0_0_30px_rgba(52,211,153,0.7)]',
        bg: 'bg-gradient-to-r from-stone-950 via-emerald-950 to-stone-950',
        icon: '🔄💩',
        titleColor: 'text-emerald-300',
      }
    : isIntercambioManos
    ? {
        border: 'border-purple-400 shadow-[0_0_30px_rgba(168,85,247,0.7)]',
        bg: 'bg-gradient-to-r from-slate-950 via-purple-950 to-slate-950',
        icon: '🔄🤝',
        titleColor: 'text-purple-300',
      }
    : isCacota
    ? {
        border: 'border-amber-400 shadow-[0_0_25px_rgba(245,158,11,0.7)]',
        bg: 'bg-gradient-to-r from-stone-950 via-amber-950 to-stone-950',
        icon: '💩🔥',
        titleColor: 'text-amber-300',
      }
    : isAndale
    ? {
        border: 'border-cyan-400 shadow-[0_0_25px_rgba(34,211,238,0.6)]',
        bg: 'bg-gradient-to-r from-slate-950 via-cyan-950 to-slate-950',
        icon: '🐶🦴',
        titleColor: 'text-cyan-300',
      }
    : isRobo
    ? {
        border: 'border-yellow-300 shadow-[0_0_25px_rgba(253,224,71,0.7)]',
        bg: 'bg-gradient-to-r from-slate-950 via-yellow-950 to-slate-950',
        icon: '⚡',
        titleColor: 'text-yellow-300',
      }
    : isTier3
    ? {
        border: 'border-fuchsia-400 shadow-[0_0_25px_rgba(217,70,239,0.7)]',
        bg: 'bg-gradient-to-r from-slate-950 via-fuchsia-950 to-slate-950',
        icon: '🤤💥',
        titleColor: 'text-fuchsia-300',
      }
    : isTier2
    ? {
        border: 'border-amber-400 shadow-[0_0_20px_rgba(245,158,11,0.6)]',
        bg: 'bg-gradient-to-r from-slate-950 via-amber-950 to-slate-950',
        icon: '🐶🍖',
        titleColor: 'text-amber-300',
      }
    : {
        border: 'border-red-400 shadow-[0_0_20px_rgba(239,68,68,0.6)]',
        bg: 'bg-gradient-to-r from-slate-950 via-red-950 to-slate-950',
        icon: '🦴',
        titleColor: 'text-red-300',
      };

  return (
    <div
      onClick={onDismiss}
      className={`px-4 sm:px-5 py-2 sm:py-2.5 rounded-full border-2 ${style.border} ${style.bg} backdrop-blur-2xl shadow-[0_15px_35px_rgba(0,0,0,0.9)] flex items-center justify-center gap-2.5 sm:gap-3 w-max max-w-[92vw] sm:max-w-md text-center cursor-pointer select-none animate-scale-in transition-all hover:scale-105 active:scale-95`}
      title="Toca para descartar aviso"
    >
      <span className="text-xl sm:text-2xl animate-bounce flex-shrink-0 drop-shadow">
        {style.icon}
      </span>
      <div className="flex items-center text-center min-w-0">
        <span className={`text-xs sm:text-sm md:text-base font-black font-['Outfit'] uppercase tracking-tight whitespace-nowrap drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)] ${style.titleColor}`}>
          {taunt.message}
        </span>
      </div>
      {taunt.count > 0 && (
        <span className="relative flex items-center justify-center shrink-0">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-60"></span>
          <span className="relative px-2.5 py-0.5 sm:py-1 rounded-full bg-gradient-to-r from-red-600 to-rose-600 text-white font-mono font-black text-xs sm:text-sm shadow-lg border border-red-300 ring-2 ring-red-500/50 whitespace-nowrap">
            +{taunt.count}
          </span>
        </span>
      )}
      <span className="text-xs text-slate-400 hover:text-white ml-0.5 transition-colors">✕</span>
    </div>
  );
};
