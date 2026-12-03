import React from 'react';
import { Card, CardColor } from '../types/uno';

interface CardViewProps {
  card: Card;
  isPlayable?: boolean;
  onClick?: () => void;
  size?: 'sm' | 'table' | 'md' | 'lg' | 'xl';
  showBack?: boolean;
  highlight?: boolean;
}

// Authentic traditional UNO palette matching official cards
const TRADITIONAL_COLORS: Record<CardColor, { bg: string; text: string; border: string }> = {
  red: {
    bg: 'bg-[#d7262a]',
    text: 'text-[#d7262a]',
    border: 'border-[#d7262a]',
  },
  blue: {
    bg: 'bg-[#0062b8]',
    text: 'text-[#0062b8]',
    border: 'border-[#0062b8]',
  },
  green: {
    bg: 'bg-[#2f9e41]',
    text: 'text-[#2f9e41]',
    border: 'border-[#2f9e41]',
  },
  yellow: {
    bg: 'bg-[#ffd400]',
    text: 'text-[#e5bf00]',
    border: 'border-[#ffd400]',
  },
  wild: {
    bg: 'bg-[#18181b]',
    text: 'text-white',
    border: 'border-black',
  },
};

export const CardView: React.FC<CardViewProps> = ({
  card,
  isPlayable = false,
  onClick,
  size = 'md',
  showBack = false,
  highlight = false,
}) => {
  const sizeClasses = {
    sm: 'w-10 h-14 text-[10px] rounded-md p-0.5',
    table: 'w-14 h-20 sm:w-16 sm:h-22 text-xs rounded-lg p-0.5 sm:p-1',
    md: 'w-16 h-24 sm:w-20 sm:h-28 text-xs sm:text-sm rounded-lg sm:rounded-xl p-1',
    lg: 'w-24 h-36 sm:w-28 sm:h-40 text-sm sm:text-base rounded-xl p-1.5',
    xl: 'w-32 h-48 sm:w-36 sm:h-52 text-base sm:text-lg rounded-2xl p-2',
  }[size];

  // Classic UNO Back
  if (showBack) {
    return (
      <div
        className={`${sizeClasses} bg-white shadow-md relative flex items-center justify-center select-none overflow-hidden transition-transform`}
      >
        <div className="w-full h-full bg-[#18181b] rounded-[6px] sm:rounded-[8px] flex items-center justify-center relative overflow-hidden">
          {/* Classic tilted red oval */}
          <div className="w-[88%] h-[68%] bg-[#d7262a] rounded-[50%] transform -rotate-25 flex items-center justify-center shadow-md">
            <span className="font-black italic tracking-tighter text-[#ffd400] text-[1.1em] drop-shadow-[0_2px_2px_rgba(0,0,0,0.8)]">
              UNO
            </span>
          </div>
        </div>
      </div>
    );
  }

  if (!card) return null;

  const colorCfg = TRADITIONAL_COLORS[card.color] || TRADITIONAL_COLORS.wild;
  const isLegendary = card.type === 'wild_draw16' || card.isLegendary;

  // Format corner label with underline for 6 and 9 (standard UNO rule to prevent confusion)
  const renderCornerLabel = () => {
    if (isLegendary) return '+16';
    if (card.type === 'wild_draw4') return '+4';
    if (card.type === 'draw2') return '+2';
    if (card.type === 'skip') {
      return (
        <svg className="w-3 h-3 fill-none stroke-current stroke-[2.5]" viewBox="0 0 24 24">
          <circle cx="12" cy="12" r="9" />
          <line x1="5.6" y1="5.6" x2="18.4" y2="18.4" />
        </svg>
      );
    }
    if (card.type === 'reverse') {
      return (
        <svg className="w-3 h-3 fill-current" viewBox="0 0 24 24">
          <path d="M7 7h10v3l4-4-4-4v3H5v6h2V7zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2v4z" />
        </svg>
      );
    }
    if (card.type === 'wild') return '★';
    if (card.type === 'swap_hands') return '🤝';
    if (card.type === '6') return <span className="underline decoration-2">6</span>;
    if (card.type === '9') return <span className="underline decoration-2">9</span>;
    return card.type;
  };

  // Render traditional center graphic inside the white oval
  const renderCenterContent = () => {
    if (isLegendary) {
      return (
        <div className="flex flex-col items-center justify-center">
          <span className="font-black italic text-[1.4em] text-[#18181b] tracking-tighter drop-shadow-[0_2px_1px_rgba(0,0,0,0.3)]">
            +16
          </span>
          <span className="text-[0.45em] font-black uppercase tracking-wider text-amber-600 bg-amber-100 px-1 rounded-sm border border-amber-400">
            MÍTICA
          </span>
        </div>
      );
    }

    switch (card.type) {
      case 'swap_hands':
        return (
          <div className="flex flex-col items-center justify-center leading-none">
            <span className="text-xl sm:text-2xl drop-shadow">🤝</span>
            <span className="text-[0.45em] sm:text-[0.5em] font-black uppercase tracking-wider text-purple-900 bg-purple-100 px-1 rounded-sm border border-purple-400 mt-0.5">
              TRUEQUE
            </span>
          </div>
        );

      case 'skip':
        return (
          <svg className={`w-[60%] h-[60%] ${colorCfg.text} fill-none stroke-current stroke-[3] drop-shadow-sm`} viewBox="0 0 24 24">
            <circle cx="12" cy="12" r="9" />
            <line x1="5.6" y1="5.6" x2="18.4" y2="18.4" />
          </svg>
        );

      case 'reverse':
        return (
          <div className="flex flex-col items-center justify-center gap-0.5">
            <svg className={`w-6 h-6 sm:w-8 sm:h-8 ${colorCfg.text} fill-current drop-shadow-sm`} viewBox="0 0 24 24">
              <path d="M7 7h10v3l4-4-4-4v3H5v6h2V7zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2v4z" />
            </svg>
          </div>
        );

      case 'draw2':
        return (
          <div className="relative flex items-center justify-center">
            {/* Two overlapping traditional mini cards */}
            <div className={`w-3.5 h-5 sm:w-4 sm:h-6 ${colorCfg.bg} rounded-xs border border-white shadow transform -rotate-12`} />
            <div className={`w-3.5 h-5 sm:w-4 sm:h-6 ${colorCfg.bg} rounded-xs border border-white shadow transform rotate-12 -ml-2`} />
          </div>
        );

      case 'wild_draw4':
        return (
          <div className="flex flex-col items-center justify-center">
            {/* 4 overlapping mini cards: Blue, Green, Red, Yellow (official wild draw 4 art) */}
            <div className="relative w-8 h-8 sm:w-10 sm:h-10 flex items-center justify-center">
              <div className="absolute top-0 left-1 w-3 h-4 sm:w-3.5 sm:h-5 bg-[#0062b8] rounded-xs border border-black shadow transform -rotate-15" />
              <div className="absolute top-0 right-1 w-3 h-4 sm:w-3.5 sm:h-5 bg-[#2f9e41] rounded-xs border border-black shadow transform rotate-15" />
              <div className="absolute bottom-0 left-1 w-3 h-4 sm:w-3.5 sm:h-5 bg-[#d7262a] rounded-xs border border-black shadow transform -rotate-6" />
              <div className="absolute bottom-0 right-1 w-3 h-4 sm:w-3.5 sm:h-5 bg-[#ffd400] rounded-xs border border-black shadow transform rotate-6" />
            </div>
          </div>
        );

      case 'wild':
        return (
          <div className="w-6 h-6 sm:w-8 sm:h-8 rounded-full overflow-hidden grid grid-cols-2 shadow-md border border-black/20 transform -rotate-15">
            <span className="bg-[#d7262a]" />
            <span className="bg-[#0062b8]" />
            <span className="bg-[#ffd400]" />
            <span className="bg-[#2f9e41]" />
          </div>
        );

      default:
        return (
          <div className="font-black italic text-[1.8em] tracking-tighter text-[#18181b] drop-shadow-[2px_2px_0px_rgba(0,0,0,0.18)]">
            {card.type === '6' ? (
              <span className="underline decoration-2">6</span>
            ) : card.type === '9' ? (
              <span className="underline decoration-2">9</span>
            ) : (
              card.type
            )}
          </div>
        );
    }
  };

  return (
    <button
      type="button"
      onClick={isPlayable && onClick ? onClick : undefined}
      disabled={!isPlayable && !onClick}
      className={`
        ${sizeClasses}
        bg-white shadow-md relative flex flex-col justify-between font-['Outfit'] select-none transition-all duration-150
        ${isPlayable ? 'cursor-pointer hover:-translate-y-3 hover:scale-105 hover:shadow-2xl hover:ring-2 hover:ring-amber-300' : ''}
        ${!isPlayable && onClick ? 'opacity-65 cursor-not-allowed' : ''}
        ${highlight ? 'ring-4 ring-yellow-400 scale-105' : ''}
        ${isLegendary ? 'ring-2 ring-amber-400 shadow-[0_0_15px_rgba(251,191,36,0.6)]' : ''}
      `}
    >
      {/* Inner Color Card Body (White outer border like classic UNO) */}
      <div
        className={`w-full h-full ${colorCfg.bg} rounded-[6px] sm:rounded-[8px] flex flex-col justify-between p-1 sm:p-1.5 relative overflow-hidden`}
      >
        {/* Top-Left Corner Symbol */}
        <div className="flex items-center justify-between w-full leading-none">
          <span className="font-black text-[0.85em] text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)] flex items-center">
            {renderCornerLabel()}
          </span>
          {isLegendary && <span className="text-[0.65em] text-amber-300">👑</span>}
        </div>

        {/* Traditional Center Tilted White Oval */}
        <div className="my-auto mx-auto w-[86%] h-[68%] rounded-[50%] bg-white shadow-[inset_0_2px_4px_rgba(0,0,0,0.15)] flex items-center justify-center transform -rotate-25 border border-black/5 overflow-hidden">
          {/* Straightened Center Content */}
          <div className="transform rotate-25 flex items-center justify-center w-full h-full">
            {renderCenterContent()}
          </div>
        </div>

        {/* Bottom-Right Inverted Corner Symbol */}
        <div className="flex items-center justify-end w-full leading-none transform rotate-180">
          <span className="font-black text-[0.85em] text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)] flex items-center">
            {renderCornerLabel()}
          </span>
        </div>
      </div>

      {/* Playable Indicator */}
      {isPlayable && (
        <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
          <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-amber-500 border border-white"></span>
        </span>
      )}
    </button>
  );
};
