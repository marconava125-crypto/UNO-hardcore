import React, { useState } from 'react';
import { Card, CardColor, Player } from '../types/uno';
import { CardView } from './CardView';
import { ColorPickerModal } from './ColorPickerModal';
import { SwapHandsModal } from './SwapHandsModal';
import { isCardPlayable, isCardExactMatch } from '../utils/deck';
import { playCardSound, playChainSound, playPlus16LegendarySound, playUnoAlertSound, playJumpInSound } from '../utils/audio';

interface PlayerHandProps {
  player: Player;
  topCard: Card;
  currentColor: CardColor;
  pendingDrawCount: number;
  isMyTurn: boolean;
  opponents?: Player[];
  onPlayCard: (cardId: string, chosenColor?: CardColor, targetPlayerId?: string) => void;
  onJumpIn: (cardId: string) => void;
  onSayUno: () => void;
  onDraw?: () => void;
  drawnThisTurn?: number;
  unpunishedOpponents?: Player[];
  onCallOutUno?: (playerId: string) => void;
}

type GroupMode = 'grouped_color' | 'as_drawn';

export const PlayerHand: React.FC<PlayerHandProps> = ({
  player,
  topCard,
  currentColor,
  pendingDrawCount,
  isMyTurn,
  opponents = [],
  onPlayCard,
  onJumpIn,
  onSayUno,
  onDraw,
  drawnThisTurn = 0,
  unpunishedOpponents = [],
  onCallOutUno,
}) => {
  const [pendingWildCard, setPendingWildCard] = useState<Card | null>(null);
  const [pendingSwapCard, setPendingSwapCard] = useState<Card | null>(null);
  const [groupMode, setGroupMode] = useState<GroupMode>('grouped_color');

  const handCards = Array.isArray(player?.hand) ? player.hand : [];

  // Check if player has an exact match out of turn to steal the turn (Jump-In rule)
  const jumpInCard = !isMyTurn ? handCards.find((c) => isCardExactMatch(c, topCard)) : null;

  // Hand ordering: either grouped by color or natural hand order as drawn
  const displayedHand = groupMode === 'grouped_color'
    ? [...handCards].sort((a, b) => {
        if (a.color === b.color) return a.value - b.value;
        return a.color.localeCompare(b.color);
      })
    : handCards;

  // Group by color dictionary
  const colorGroups: Record<CardColor, Card[]> = {
    red: [],
    blue: [],
    green: [],
    yellow: [],
    wild: [],
  };
  handCards.forEach((c) => {
    if (colorGroups[c.color]) {
      colorGroups[c.color].push(c);
    }
  });

  const handleCardClick = (card: Card) => {
    if (!isMyTurn) {
      // Jump-In rule: if player has exact identical card out of turn, steal it!
      if (isCardExactMatch(card, topCard)) {
        playJumpInSound();
        onJumpIn(card.id);
      }
      return;
    }

    const playable = isCardPlayable(card, topCard, currentColor, pendingDrawCount);
    if (!playable) return;

    // Regla 2: Intercambio de mazo (Trueque) - Elige jugador destino
    if (card.type === 'swap_hands') {
      // Requisito: Si te queda 1 sola carta y es la carta de trueque, ¡te deja ganar directamente sin intercambiar!
      if (player.hand.length === 1) {
        playCardSound();
        onPlayCard(card.id);
        return;
      }
      if (opponents.length === 1) {
        playCardSound();
        onPlayCard(card.id, undefined, opponents[0].id);
        return;
      }
      setPendingSwapCard(card);
      return;
    }

    if (card.color === 'wild') {
      setPendingWildCard(card);
      return;
    }

    if (card.type === 'draw2') {
      playChainSound(pendingDrawCount + 2);
    } else {
      playCardSound();
    }

    onPlayCard(card.id);
  };

  const handleSwapPlayerSelected = (targetPlayerId: string) => {
    if (!pendingSwapCard) return;
    playCardSound();
    onPlayCard(pendingSwapCard.id, undefined, targetPlayerId);
    setPendingSwapCard(null);
  };

  const handleColorSelected = (color: CardColor) => {
    if (!pendingWildCard) return;

    if (pendingWildCard.type === 'wild_draw16') {
      playPlus16LegendarySound();
    } else if (pendingWildCard.type === 'wild_draw4') {
      playChainSound(pendingDrawCount + 4);
    } else {
      playCardSound();
    }

    onPlayCard(pendingWildCard.id, color);
    setPendingWildCard(null);
  };

  const canSayUno = (player.hand.length === 2 || player.hand.length === 1) && !player.saidUno;
  const hasPlayableCard = handCards.some((c) => isCardPlayable(c, topCard, currentColor, pendingDrawCount));

  // Render a single card element with Jump-In badge
  const renderCardItem = (card: Card) => {
    const isExact = !isMyTurn && isCardExactMatch(card, topCard);
    const playable = (isMyTurn && isCardPlayable(card, topCard, currentColor, pendingDrawCount)) || isExact;

    return (
      <div
        key={card.id}
        className={`relative flex-shrink-0 transition-all duration-200 ${
          playable
            ? 'hover:-translate-y-3.5 hover:scale-105 z-10 drop-shadow-[0_8px_16px_rgba(0,0,0,0.5)]'
            : isMyTurn
            ? 'opacity-65 saturate-75 hover:opacity-95 hover:saturate-100'
            : 'opacity-90'
        }`}
      >
        {isExact && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              playJumpInSound();
              onJumpIn(card.id);
            }}
            className="absolute -top-3 left-1/2 -translate-x-1/2 z-30 px-2 py-0.5 rounded-full bg-yellow-400 text-slate-950 font-black text-[9px] uppercase tracking-wider shadow-lg animate-bounce border border-slate-950 whitespace-nowrap cursor-pointer hover:scale-105 active:scale-95"
            title="¡Toca para robar el turno con esta carta idéntica!"
          >
            ⚡ ¡ROBAR!
          </button>
        )}
        <CardView
          card={card}
          isPlayable={playable}
          onClick={() => handleCardClick(card)}
          size="md"
          highlight={isExact}
        />
      </div>
    );
  };

  if (player?.isSpectator) {
    return (
      <div className="w-full flex flex-col items-center select-none z-30 pb-3 px-3">
        <div className="w-full max-w-md p-3 rounded-2xl bg-slate-900/95 border border-amber-500/50 shadow-2xl backdrop-blur-xl flex items-center gap-3 text-slate-100">
          <div className="w-10 h-10 rounded-full bg-amber-500/20 border border-amber-400 flex items-center justify-center text-xl shrink-0">
            👁️
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-black text-xs text-amber-300 uppercase tracking-wide">
                Modo Espectador
              </span>
              <span className="px-1.5 py-0.5 rounded bg-amber-400/20 border border-amber-400/40 text-[9px] font-bold text-amber-200">
                Legal
              </span>
            </div>
            <p className="text-[11px] text-slate-300 leading-tight mt-0.5">
              Entraste con la ronda en curso. Observa el juego; entrarás a la mesa en cuanto empiece la siguiente ronda.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full flex flex-col items-center select-none z-30 pb-2">
      {/* UNO PUNISHMENT BANNER IN PLAYER'S GAME AREA (Slim pill format) */}
      {unpunishedOpponents.length > 0 && (
        <div className="w-full max-w-lg px-3 py-1 mb-1 rounded-full bg-gradient-to-r from-red-600 via-rose-600 to-amber-600 border border-yellow-300 shadow-lg flex items-center justify-between gap-2 text-white animate-pulse">
          <div className="flex items-center gap-1.5 truncate">
            <span className="text-base">🚨</span>
            <span className="font-black text-[11px] sm:text-xs truncate">
              {unpunishedOpponents.length === 1
                ? `¡${(unpunishedOpponents[0]?.name || 'Rival').toUpperCase()} no dijo UNO!`
                : `¡Colegas sin decir UNO!`}
            </span>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            {unpunishedOpponents.map((opp) => {
              const safeName = opp?.name || 'Rival';
              const firstName = safeName.split(' ')[0] || safeName;
              return (
                <button
                  key={opp.id}
                  type="button"
                  onClick={() => onCallOutUno?.(opp.id)}
                  className="px-2.5 py-0.5 rounded-lg bg-yellow-400 hover:bg-yellow-300 active:scale-95 text-slate-950 font-black text-[10px] uppercase shadow border border-slate-950 cursor-pointer whitespace-nowrap transition-transform flex items-center gap-1"
                  title={`Castigar a ${safeName}`}
                >
                  <span>💥</span>
                  <span>+2 {firstName.toUpperCase()}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Action & Stats Bar */}
      <div className="w-full max-w-5xl px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 text-xs">
        {/* Left: Hand View Mode (Strictly 2 options: Por Color or Como te salgan) */}
        <div className="flex items-center gap-1 bg-slate-900/90 border border-slate-700/80 px-1.5 py-1 rounded-2xl shadow backdrop-blur-md">
          <span className="text-[10px] font-bold text-slate-400 uppercase ml-1 mr-0.5 hidden sm:inline">
            Vista:
          </span>
          <button
            type="button"
            onClick={() => setGroupMode('grouped_color')}
            className={`px-3 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              groupMode === 'grouped_color'
                ? 'bg-amber-400 text-slate-950 shadow-md font-black'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            🎨 Por Color
          </button>
          <button
            type="button"
            onClick={() => setGroupMode('as_drawn')}
            className={`px-3 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              groupMode === 'as_drawn'
                ? 'bg-amber-400 text-slate-950 shadow-md font-black'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            🎲 Como te salgan
          </button>
        </div>

        {/* Right: Turn action buttons (Robar turno Jump-In, Cantar UNO) */}
        <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap justify-end">

          {/* BOTÓN LLAMATIVO EN ÁREA DE JUEGO: ROBAR TURNO CON CARTA IDÉNTICA FUERA DE TURNO (JUMP-IN) */}
          {jumpInCard && !isMyTurn && (
            <button
              type="button"
              onClick={() => {
                playJumpInSound();
                onJumpIn(jumpInCard.id);
              }}
              className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 hover:brightness-110 active:scale-95 text-slate-950 font-black text-xs uppercase tracking-wider shadow-[0_0_16px_rgba(250,204,21,0.7)] ring-2 ring-yellow-300 animate-pulse cursor-pointer flex items-center gap-1.5 transition-all"
              title="¡Tienes carta idéntica! Roba el turno fuera de tu turno"
            >
              <span>⚡</span>
              <span>Robar turno</span>
            </button>
          )}

          {/* PUNISH UNO BUTTON IN ACTION BAR (Directly in player's game area) */}
          {unpunishedOpponents.map((opp) => {
            const safeName = opp?.name || 'Rival';
            const firstName = safeName.split(' ')[0] || safeName;
            return (
              <button
                key={opp.id}
                type="button"
                onClick={() => onCallOutUno?.(opp.id)}
                className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-red-600 via-rose-600 to-red-700 hover:from-red-500 hover:to-rose-500 text-white font-black text-xs uppercase tracking-wider shadow-xl animate-pulse border-2 border-yellow-300 cursor-pointer flex items-center gap-1"
                title={`Castigar a ${safeName} por no cantar UNO`}
              >
                <span>🚨</span>
                <span>¡Castigar a {firstName}!</span>
              </button>
            );
          })}

          {/* SAY UNO BUTTON */}
          <button
            type="button"
            disabled={!canSayUno}
            onClick={() => {
              playUnoAlertSound();
              onSayUno();
            }}
            title={
              player.hand.length === 2
                ? '⚠️ ¡Cuidado! Si dices UNO teniendo 2 cartas comerás 1 carta de penalización'
                : canSayUno
                ? '¡Cantar UNO antes de que te descubran!'
                : player.saidUno
                ? '¡Ya dijiste UNO!'
                : 'Solo puedes cantar UNO con 1 o 2 cartas'
            }
            className={`px-3.5 py-1.5 rounded-xl font-black text-xs uppercase tracking-wider shadow-xl flex items-center gap-1.5 transition-all ${
              canSayUno
                ? 'bg-gradient-to-r from-yellow-400 via-amber-500 to-red-500 text-slate-950 ring-4 ring-yellow-400/70 animate-bounce scale-105 cursor-pointer'
                : player.saidUno
                ? 'bg-emerald-600 text-white cursor-default'
                : 'bg-slate-800 text-slate-500 cursor-not-allowed opacity-60'
            }`}
          >
            <span>📢</span>
            <span>{player.saidUno ? '¡DIJISTE UNO!' : '¡UNO!'}</span>
          </button>
        </div>
      </div>

      {/* Warning banner if chain attacks user */}
      {isMyTurn && pendingDrawCount > 0 && (
        <div className="my-1 px-4 py-1.5 rounded-2xl bg-gradient-to-r from-red-600 via-rose-600 to-amber-600 border border-yellow-300 text-white font-black text-xs uppercase tracking-wider flex items-center gap-2 animate-bounce shadow-xl">
          <span>⚠️</span>
          <span>
            ¡CADENA DE +{pendingDrawCount}! Tira otro +4, +2 o Salto de color, o te tocará comerlas todas.
          </span>
        </div>
      )}

      {/* CARDS DISPLAY CONTAINER ACCORDING TO VIEW MODE */}
      {groupMode === 'grouped_color' ? (
        /* Organized by Color Clusters: All cards sorted by color! */
        <div className="w-full max-w-5xl px-3 py-2 flex items-start justify-center gap-2 sm:gap-4 overflow-x-auto scrollbar-thin">
          {(['red', 'blue', 'green', 'yellow', 'wild'] as CardColor[]).map((cColor) => {
            const cardsInColor = colorGroups[cColor];
            if (cardsInColor.length === 0) return null;

            const colorBadgeClasses = {
              red: 'bg-[#d7262a] text-white',
              blue: 'bg-[#0062b8] text-white',
              green: 'bg-[#2f9e41] text-white',
              yellow: 'bg-[#ffd400] text-slate-950 font-black',
              wild: 'bg-zinc-800 text-white border border-zinc-600',
            }[cColor];

            const colorNames = {
              red: 'Rojos',
              blue: 'Azules',
              green: 'Verdes',
              yellow: 'Amarillos',
              wild: 'Comodines',
            }[cColor];

            return (
              <div
                key={cColor}
                className="flex flex-col items-center bg-slate-900/60 border border-slate-800/80 rounded-2xl p-1.5 sm:p-2 min-w-[70px]"
              >
                <div
                  className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase mb-1 shadow ${colorBadgeClasses}`}
                >
                  {colorNames} ({cardsInColor.length})
                </div>
                <div className="flex flex-wrap items-center justify-center gap-1">
                  {cardsInColor.map(renderCardItem)}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Como te salgan: Hand in natural dealing/drawing order */
        <div className="w-full max-w-5xl px-3 py-2 flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 overflow-y-auto max-h-56 scrollbar-thin">
          {displayedHand.map(renderCardItem)}
        </div>
      )}

      {/* Wild Color Selection Modal */}
      <ColorPickerModal
        isOpen={Boolean(pendingWildCard)}
        cardName={
          pendingWildCard?.type === 'wild_draw16'
            ? '+16'
            : pendingWildCard?.type === 'wild_draw4'
            ? '+4'
            : 'Comodín'
        }
        onSelectColor={handleColorSelected}
        onCancel={() => setPendingWildCard(null)}
      />

      {/* Regla 2: Trueque (Intercambio de Mazo) Target Selection Modal */}
      <SwapHandsModal
        isOpen={Boolean(pendingSwapCard)}
        opponents={opponents}
        onSelectPlayer={handleSwapPlayerSelected}
        onCancel={() => setPendingSwapCard(null)}
      />
    </div>
  );
};
