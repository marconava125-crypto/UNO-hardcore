import React from 'react';
import { Player, Card, CardColor, TauntEvent, ChatMessage } from '../types/uno';
import { CardView } from './CardView';
import { TableDirectionIndicator } from './TableDirectionIndicator';
import { TableCenterEvent } from './TableCenterEvent';

interface CircularOpponent {
  player: Player;
  seatLabel: string;
}

interface CircularTableArenaProps {
  opponents: CircularOpponent[];
  myPlayer: Player;
  isMyTurn: boolean;
  currentTurnPlayerId: string;
  direction: 1 | -1;
  drawPileCount: number;
  reshuffleCount: number;
  maxReshuffles: number;
  pendingDrawCount: number;
  topCard: Card | null;
  currentColor: CardColor;
  discardPileCount: number;
  activeTaunt: TauntEvent | null;
  chatMessages?: ChatMessage[];
  turnTimeLeft?: number;
  onDraw: () => void;
  onCallOutUno: (playerId: string) => void;
  onDismissTaunt: () => void;
}

interface SeatLayout {
  xPercent: number;
  yPercent: number;
  side: 'top' | 'bottom' | 'left' | 'right';
}

const COLOR_NAMES_ES: Record<CardColor, { label: string; badge: string; border: string }> = {
  red: { label: 'Rojo', badge: 'bg-[#d7262a] text-white', border: 'border-red-400 shadow-red-500/40' },
  blue: { label: 'Azul', badge: 'bg-[#0062b8] text-white', border: 'border-blue-400 shadow-blue-500/40' },
  green: { label: 'Verde', badge: 'bg-[#2f9e41] text-white', border: 'border-emerald-400 shadow-emerald-500/40' },
  yellow: { label: 'Amarillo', badge: 'bg-[#ffd400] text-slate-950 font-black', border: 'border-amber-300 shadow-amber-400/40' },
  wild: { label: 'Comodín', badge: 'bg-zinc-800 text-white', border: 'border-zinc-500 shadow-purple-500/40' },
};

/**
 * Calculates coordinates for player seats around the single unified 4:5 vertical casino table.
 *
 * Requirements:
 * 1. ZONA CENTRAL PROTEGIDA: mazo, descarte, dirección y revueltas viven en el centro.
 *    La mesa tiene al menos 16px de margen interior por todos lados.
 * 2. CENTRADO BALANCEADO: Revueltas y color arriba, mazo y descarte con flecha al centro,
 *    botón de comer abajo del mazo y contador de descarte debajo del descarte. Sin mitades vacías.
 * 3. ASIENTOS: separados de la mesa al menos 12px, sin tocar el tapete ni encimarse entre sí.
 *    Insignia de cartas fija en 20px de altura (crece solo en ancho si son 2 dígitos).
 * 4. DISTRIBUCIÓN POR NÚMERO DE JUGADORES (2 a 6):
 *    - 2 jugadores: 1 rival arriba al centro.
 *    - 3 jugadores: 2 rivales arriba (izquierda y derecha).
 *    - 4 jugadores: 1 rival arriba al centro, 1 a la izquierda y 1 a la derecha.
 *    - 5 jugadores: 2 arriba, 1 a cada lado.
 *    - 6 jugadores (5 rivales): 2 arriba, 2 a la izquierda y 1 a la derecha.
 * 5. MI PASTILLA "YO": texto de alto contraste, legible y tenue fuera de turno, brillante en mi turno.
 */
function calculateSeats(totalSeats: number): SeatLayout[] {
  // Seat 0 is always "YO" (centrada debajo de la mesa con más de 14px de separación)
  const yoSeat: SeatLayout = { xPercent: 50, yPercent: 94, side: 'bottom' };

  if (totalSeats >= 6) {
    // 6 Players: YO + 5 Opponents
    // 2 arriba, 2 a la izquierda y 1 a la derecha (balanceado en orden horario)
    return [
      yoSeat,                                           // 0: YO (centro abajo)
      { xPercent: 7.5, yPercent: 72, side: 'left' },    // 1: Esquina inferior izquierda
      { xPercent: 7.5, yPercent: 32, side: 'left' },    // 2: Lado izquierdo superior
      { xPercent: 28, yPercent: 6, side: 'top' },       // 3: Arriba izquierda
      { xPercent: 72, yPercent: 6, side: 'top' },       // 4: Arriba derecha
      { xPercent: 92.5, yPercent: 50, side: 'right' },  // 5: Lado derecho
    ];
  }

  if (totalSeats === 5) {
    // 5 Players: YO + 4 Opponents
    // 2 arriba, 1 a cada lado
    return [
      yoSeat,                                           // 0: YO
      { xPercent: 7.5, yPercent: 50, side: 'left' },    // 1: Izquierda
      { xPercent: 28, yPercent: 6, side: 'top' },       // 2: Arriba izquierda
      { xPercent: 72, yPercent: 6, side: 'top' },       // 3: Arriba derecha
      { xPercent: 92.5, yPercent: 50, side: 'right' },  // 4: Derecha
    ];
  }

  if (totalSeats === 4) {
    // 4 Players: YO + 3 Opponents
    // 1 arriba al centro, 1 a la izquierda y 1 a la derecha
    return [
      yoSeat,                                           // 0: YO
      { xPercent: 7.5, yPercent: 50, side: 'left' },    // 1: Izquierda
      { xPercent: 50, yPercent: 6, side: 'top' },       // 2: Arriba al centro
      { xPercent: 92.5, yPercent: 50, side: 'right' },  // 3: Derecha
    ];
  }

  if (totalSeats === 3) {
    // 3 Players: YO + 2 Opponents
    // 2 rivales arriba
    return [
      yoSeat,                                           // 0: YO
      { xPercent: 28, yPercent: 6, side: 'top' },       // 1: Arriba izquierda
      { xPercent: 72, yPercent: 6, side: 'top' },       // 2: Arriba derecha
    ];
  }

  // 2 Players: YO + 1 Opponent
  return [
    yoSeat,                                             // 0: YO
    { xPercent: 50, yPercent: 6, side: 'top' },         // 1: Arriba al centro
  ];
}

export const CircularTableArena: React.FC<CircularTableArenaProps> = ({
  opponents,
  myPlayer,
  isMyTurn,
  currentTurnPlayerId,
  direction,
  drawPileCount,
  reshuffleCount,
  maxReshuffles,
  pendingDrawCount,
  topCard,
  currentColor,
  discardPileCount,
  activeTaunt,
  chatMessages = [],
  turnTimeLeft = 25,
  onDraw,
  onCallOutUno,
  onDismissTaunt,
}) => {
  const isClockwise = direction === 1;

  // Real-time turn timer visual circular bar calculations (No text numbers)
  const safeTurnTimeLeft = Math.max(0, Math.min(25, turnTimeLeft ?? 25));
  const timerStrokeColor =
    safeTurnTimeLeft <= 5 ? '#ef4444' : safeTurnTimeLeft <= 10 ? '#f97316' : '#f59e0b';
  // Perimeter for r=19 circle (viewBox 44x44 for Opponents)
  const oppCircumference = 2 * Math.PI * 19;
  const oppDashoffset = oppCircumference * (1 - safeTurnTimeLeft / 25);
  // Perimeter for r=15 circle (viewBox 36x36 for YO)
  const yoCircumference = 2 * Math.PI * 15;
  const yoDashoffset = yoCircumference * (1 - safeTurnTimeLeft / 25);

  // Total players at table = you (1) + opponents
  const totalPlayers = Math.min(6, opponents.length + 1);
  const seats = calculateSeats(totalPlayers);

  // Seat 0 is always "YO"
  const mySeat = seats[0] || { xPercent: 50, yPercent: 94, side: 'bottom' as const };

  const reshufflesLeft = Math.max(0, maxReshuffles - reshuffleCount);
  const colorInfo = COLOR_NAMES_ES[currentColor] || COLOR_NAMES_ES.red;

  const dummyDeckCard: Card = {
    id: 'deck_back_display',
    color: 'wild',
    type: '0',
    value: 0,
  };

  // Helper to find recent message (last 5.5s) for each player by senderName
  const getRecentMessage = (playerName: string) => {
    if (!chatMessages || chatMessages.length === 0) return null;
    const now = Date.now();
    for (let i = chatMessages.length - 1; i >= 0; i--) {
      const m = chatMessages[i];
      if (m.senderName === playerName && now - m.timestamp < 5500) {
        return m;
      }
    }
    return null;
  };

  const myRecentMsg = getRecentMessage(myPlayer.name);

  // Subtle ambient border glow reacting to current active card color
  const tableBorderColor = {
    red: 'border-red-400/60 shadow-[0_15px_40px_rgba(220,38,38,0.3)]',
    blue: 'border-sky-400/60 shadow-[0_15px_40px_rgba(2,132,199,0.3)]',
    green: 'border-emerald-400/60 shadow-[0_15px_40px_rgba(34,197,94,0.3)]',
    yellow: 'border-amber-300/60 shadow-[0_15px_40px_rgba(234,179,8,0.3)]',
    wild: 'border-purple-400/60 shadow-[0_15px_40px_rgba(168,85,247,0.3)]',
  }[currentColor] || 'border-emerald-400/50 shadow-[0_15px_40px_rgba(0,0,0,0.85)]';

  return (
    <div className="relative w-full flex-1 flex flex-col items-center justify-center my-auto px-1 sm:px-2 py-0.5 select-none overflow-visible">
      {/* Stadium Container holding the Table and all Perimeter Seats */}
      <div className="relative w-full max-w-[370px] sm:max-w-md h-[380px] xs:h-[395px] flex items-center justify-center">

        {/* ========================================================
            1 & 2. FORMA DE LA MESA Y CONTENIDO CENTRADO Y BALANCEADO:
            - Un solo tapete verde liso con borde fino y esquinas muy redondeadas.
            - Proporción vertical ~4:5 (234px × 295px).
            - Margen interior de al menos 16px por todos lados (p-4).
            - Distribución balanceada:
              * Arriba: Revueltas (izq) e Indicador de color (der).
              * Centro: Mazo (izq), Flecha de dirección (centro) y Carta de descarte (der).
              * Abajo: Botón de comer debajo del mazo, y contador de descarte debajo del descarte.
              * Cero mitades vacías.
           ======================================================== */}
        <div
          className={`relative w-[230px] xs:w-[240px] sm:w-[256px] h-[288px] xs:h-[300px] sm:h-[320px] rounded-[42px] xs:rounded-[48px] sm:rounded-[54px] bg-gradient-to-b from-[#166534] via-[#15803d] to-[#14532d] border-2 ${tableBorderColor} shadow-[0_20px_50px_rgba(0,0,0,0.9),inset_0_0_30px_rgba(0,0,0,0.35)] flex flex-col justify-between items-center p-4 transition-all duration-500`}
        >
          {/* Subtle smooth fabric felt grain texture */}
          <div
            className="absolute inset-0 rounded-[40px] xs:rounded-[46px] sm:rounded-[52px] opacity-15 pointer-events-none mix-blend-overlay"
            style={{
              backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='feltGrain'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23feltGrain)'/%3E%3C/svg%3E")`,
              backgroundRepeat: 'repeat',
            }}
          />

          {/* Overhead Spotlight Cone falling on center felt */}
          <div className="absolute inset-0 rounded-[40px] xs:rounded-[46px] sm:rounded-[52px] bg-[radial-gradient(ellipse_at_50%_45%,_rgba(255,255,255,0.12)_0%,_transparent_70%)] pointer-events-none" />

          {/* --------------------------------------------------------
              FILA SUPERIOR DENTRO DE LA MESA:
              "Revueltas" (izq) y el Indicador de color (der)
             -------------------------------------------------------- */}
          <div className="relative z-10 w-full flex items-center justify-between px-1">
            {/* Revueltas Badge */}
            <div className="flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-950/90 border border-slate-700/80 text-[10px] sm:text-[11px] text-slate-300 shadow whitespace-nowrap">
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

            {/* Current Active Color Chip */}
            <div
              className={`flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] sm:text-[11px] font-black shadow border transition-all duration-300 whitespace-nowrap ${colorInfo.badge} ${colorInfo.border}`}
            >
              <span className="w-2 h-2 rounded-full bg-white animate-pulse shadow-[0_0_6px_white]" />
              <span className="tracking-wide uppercase font-black">{colorInfo.label}</span>
            </div>
          </div>

          {/* --------------------------------------------------------
              FILA CENTRAL DENTRO DE LA MESA:
              Mazo y descarte con la flecha de dirección en el centro
             -------------------------------------------------------- */}
          <div className="relative z-10 w-full flex items-center justify-between px-1 my-auto">
            {/* Mazo (Deck card stack) */}
            <div className="flex flex-col items-center">
              <div className="relative group">
                {/* Physical stack layer 3 (Bottom) */}
                <div className="absolute top-1 left-1 w-14 h-20 sm:w-16 sm:h-22 rounded-lg bg-slate-900 border-r border-b border-stone-300/80 shadow-[0_4px_10px_rgba(0,0,0,0.9)] transform rotate-3 pointer-events-none" />
                {/* Physical stack layer 2 (Middle) */}
                <div className="absolute top-0.5 left-0.5 w-14 h-20 sm:w-16 sm:h-22 rounded-lg bg-slate-900 border-r border-b border-stone-200/90 shadow-[0_2px_8px_rgba(0,0,0,0.8)] transform -rotate-1.5 pointer-events-none" />

                {/* Top Deck Card */}
                <div
                  onClick={onDraw}
                  className="relative transition-all duration-200 cursor-pointer hover:scale-105 active:scale-95 hover:-translate-y-1"
                  title={isMyTurn ? 'Robar carta del mazo (tu turno)' : 'Robar carta fuera de tu turno'}
                >
                  <div className="rounded-lg shadow-xl drop-shadow-[0_8px_16px_rgba(0,0,0,0.95)]">
                    <CardView card={dummyDeckCard} showBack size="table" />
                  </div>

                  {/* Cards left badge */}
                  <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 px-2 py-0.2 rounded-full bg-black/95 border border-amber-400/80 text-[9px] sm:text-[10px] font-mono font-black text-amber-300 shadow-lg whitespace-nowrap flex items-center gap-0.5">
                    <span>🃏</span>
                    <span>{drawPileCount}</span>
                  </div>

                  {/* Draw glow if it's player's turn */}
                  {isMyTurn && (
                    <div className="absolute -inset-1 rounded-xl border-2 border-amber-300 ring-2 ring-amber-400/50 shadow-[0_0_15px_rgba(250,204,21,0.6)] animate-pulse pointer-events-none" />
                  )}
                </div>
              </div>
            </div>

            {/* Flecha de Dirección (Rotating arrow circle + direction text) */}
            <div className="flex flex-col items-center gap-1 shrink-0 px-1">
              <TableDirectionIndicator direction={direction} />
              <span className="text-[7px] xs:text-[8px] font-black uppercase text-amber-300 whitespace-nowrap bg-black/90 px-1.5 py-0.5 rounded-full border border-amber-400/50 shadow-md">
                {isClockwise ? '➡️ A tu izq.' : '⬅️ A tu der.'}
              </span>
            </div>

            {/* Descarte (Discard top card stack + count badge) */}
            <div className="flex flex-col items-center">
              <div className="relative">
                {/* Layer under-card for depth */}
                <div className="absolute top-1 -left-1 w-14 h-20 sm:w-16 sm:h-22 rounded-lg bg-slate-900/90 border border-slate-700/80 shadow-[0_2px_8px_rgba(0,0,0,0.8)] transform -rotate-6 pointer-events-none" />

                {/* Current Top Card */}
                <div className="relative transform rotate-2 transition-transform duration-300 hover:rotate-0">
                  <div className="rounded-lg shadow-xl drop-shadow-[0_8px_16px_rgba(0,0,0,0.95)]">
                    <CardView
                      card={topCard || { id: 'default_top', color: currentColor, type: '0', value: 0 }}
                      size="table"
                    />
                  </div>

                  {/* Cards count in discard badge */}
                  <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 px-2 py-0.2 rounded-full bg-black/95 border border-slate-600/80 text-[9px] sm:text-[10px] font-mono text-slate-300 shadow-lg whitespace-nowrap flex items-center gap-0.5">
                    <span className="text-[9px]">📥</span>
                    <span>{discardPileCount}</span>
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
          </div>

          {/* --------------------------------------------------------
              FILA INFERIOR DENTRO DE LA MESA:
              ÚNICO botón de comer debajo del mazo, y contador de descarte
              debajo del descarte para equilibrio perfecto sin mitad vacía
             -------------------------------------------------------- */}
          <div className="relative z-10 w-full flex items-center justify-between px-1">
            {/* Botón de Comer (ÚNICO en todo el juego, debajo del mazo) */}
            <div className="flex items-center justify-center w-[92px] xs:w-[98px]">
              <button
                type="button"
                onClick={onDraw}
                className={`w-full py-1.5 px-2 rounded-xl font-black text-[10px] xs:text-[11px] uppercase tracking-wider shadow-lg transition-all flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap ${
                  pendingDrawCount > 0
                    ? 'bg-gradient-to-r from-red-600 via-rose-600 to-amber-600 text-white ring-2 ring-red-400 animate-pulse hover:scale-105 active:scale-95'
                    : isMyTurn
                    ? 'bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 hover:brightness-110 text-slate-950 shadow-[0_0_15px_rgba(250,204,21,0.6)] border border-yellow-200 hover:scale-105 active:scale-95'
                    : 'bg-slate-950/90 hover:bg-slate-900 text-amber-300 border border-slate-700 hover:scale-105 active:scale-95'
                }`}
                title={isMyTurn ? 'Robar carta del mazo (tu turno)' : 'Robar carta fuera de tu turno'}
              >
                <span>{pendingDrawCount > 0 ? '💀' : '🃏'}</span>
                <span>
                  {pendingDrawCount > 0
                    ? `Comer +${pendingDrawCount}`
                    : (myPlayer?.drawnThisTurn || 0) > 0
                    ? `Comer (${(myPlayer?.drawnThisTurn || 0) + 1})`
                    : 'Comer carta'}
                </span>
              </button>
            </div>

            {/* Contador de Descarte (Equilibra visualmente debajo del descarte) */}
            <div className="flex items-center justify-center w-[92px] xs:w-[98px]">
              <div className="w-full py-1 px-2 rounded-xl bg-slate-950/85 border border-slate-700/80 text-[10px] font-mono font-bold text-slate-300 flex items-center justify-center gap-1 shadow whitespace-nowrap">
                <span>📥</span>
                <span>{discardPileCount} cartas</span>
              </div>
            </div>
          </div>
        </div>

        {/* ========================================================
            TAUNT & PENALTY EVENT BANNER
            Floats cleanly over top of table area without covering seats
           ======================================================== */}
        {activeTaunt && (
          <div
            className={`absolute z-40 -translate-x-1/2 -translate-y-1/2 left-1/2 flex items-center justify-center pointer-events-auto transition-all ${
              totalPlayers === 2 || totalPlayers === 4 ? 'top-[22%]' : 'top-[6%]'
            }`}
          >
            <TableCenterEvent
              taunt={activeTaunt}
              onDismiss={onDismissTaunt}
            />
          </div>
        )}

        {/* ========================================================
            6. MI PASTILLA "YO":
            - Texto de alto contraste siempre (blanco brillante sobre negro fuera de turno,
              negro nítido sobre dorado en mi turno).
            - Más tenue pero completamente legible cuando no es mi turno.
            - Borde dorado brillante y animación en mi turno.
           ======================================================== */}
        <div
          className="absolute z-30 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center select-none"
          style={{
            left: `${mySeat.xPercent}%`,
            top: `${mySeat.yPercent}%`,
          }}
        >
          {/* Comic Speech Bubble for "YO" */}
          {myRecentMsg && (
            <div className="absolute bottom-[130%] mb-1 left-1/2 -translate-x-1/2 z-40 px-3 py-1 rounded-2xl bg-slate-950/95 border-2 border-amber-400 text-amber-200 text-xs font-black shadow-2xl animate-scale-in flex items-center gap-1.5 pointer-events-none w-max max-w-[240px] xs:max-w-[280px] text-center">
              <span className="shrink-0 text-sm">💬</span>
              <span className="break-words leading-tight text-amber-100 font-extrabold">{myRecentMsg.text}</span>
              <div className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-2.5 h-2.5 bg-slate-950 border-r-2 border-b-2 border-amber-400 rotate-45" />
            </div>
          )}

          {/* Pastilla "YO" de alto contraste con anillo de tiempo circular */}
          <div
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-black shadow-2xl backdrop-blur-xl transition-all duration-300 relative ${
              myPlayer.isSpectator
                ? 'bg-indigo-950/95 text-indigo-200 border-2 border-indigo-400/80 shadow-lg'
                : isMyTurn
                ? 'bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 text-slate-950 border-2 border-amber-300 ring-4 ring-yellow-400/80 shadow-[0_0_25px_rgba(250,204,21,0.9)] scale-105'
                : 'bg-slate-950/95 text-white border-2 border-slate-600/90 shadow-lg'
            }`}
          >
            {/* Avatar Circle with Circular Time Ring (barra circular perra sobre emoji) */}
            <div className="relative flex items-center justify-center">
              <div
                className={`w-7 h-7 rounded-full flex items-center justify-center text-sm relative z-10 transition-colors ${
                  isMyTurn ? 'bg-amber-950/70' : 'bg-slate-900/60'
                }`}
              >
                <span className="drop-shadow select-none">
                  {myPlayer.isSpectator ? '👁️' : (myPlayer.avatar || '⭐')}
                </span>
              </div>
              {isMyTurn && (
                <svg
                  className={`absolute -inset-1 w-9 h-9 -rotate-90 pointer-events-none z-20 ${
                    safeTurnTimeLeft <= 5 ? 'animate-pulse' : ''
                  }`}
                  viewBox="0 0 36 36"
                  style={{
                    filter:
                      safeTurnTimeLeft <= 5
                        ? 'drop-shadow(0 0 6px rgba(239, 68, 68, 0.95))'
                        : safeTurnTimeLeft <= 10
                        ? 'drop-shadow(0 0 5px rgba(249, 115, 22, 0.85))'
                        : 'drop-shadow(0 0 5px rgba(245, 158, 11, 0.85))',
                  }}
                >
                  <circle
                    cx="18"
                    cy="18"
                    r="15"
                    stroke="rgba(0, 0, 0, 0.4)"
                    strokeWidth="3"
                    fill="none"
                  />
                  <circle
                    cx="18"
                    cy="18"
                    r="15"
                    stroke={timerStrokeColor}
                    strokeWidth="3.2"
                    strokeDasharray={yoCircumference}
                    strokeDashoffset={yoDashoffset}
                    strokeLinecap="round"
                    fill="none"
                    className="transition-all duration-1000 ease-linear"
                  />
                </svg>
              )}
            </div>

            <span className="tracking-wider uppercase font-black text-xs">
              {myPlayer.isSpectator ? 'ESPECTADOR' : 'YO'}
            </span>

            {isMyTurn && <span className="text-[10px] text-slate-950 font-black">⭐</span>}
          </div>

          {/* Burbuja pequeña '¡UNO!' abajo de mi avatar/pastilla cuando me queda 1 carta */}
          {(myPlayer.cardCount === 1 || myPlayer.hand?.length === 1) && (
            <div className="mt-1 z-30 animate-bounce">
              <div className={`px-2.5 py-0.5 rounded-full font-black text-[10px] uppercase tracking-wider shadow-xl border flex items-center gap-1 whitespace-nowrap ${
                myPlayer.saidUno
                  ? 'bg-gradient-to-r from-red-600 via-rose-500 to-amber-500 border-yellow-300 text-white shadow-red-500/50'
                  : 'bg-yellow-400 text-slate-950 border-slate-950 ring-2 ring-red-500 animate-pulse'
              }`}>
                <span>💬</span>
                <span>¡UNO!</span>
              </div>
            </div>
          )}
        </div>

        {/* ========================================================
            4 & 5. ASIENTOS COMPACTOS DE RIVALES:
            - Separados de la mesa al menos 12px (tienen >20px de separación real).
            - Anillo circular de tiempo de turno en el avatar del rival en turno.
            - Contador de cartas fija en 20px de altura (crece solo en ancho si son 2 dígitos).
            - Insignia en la esquina superior derecha sin tapar la cara.
            - Nombre completo debajo con elipsis si es largo.
            - Etiqueta "BOT" en esquina inferior sin que nada la cubra.
           ======================================================== */}
        {opponents.map(({ player: opp }, idx) => {
          const seat = seats[idx + 1] || seats[1];
          const isOppTurn = opp.id === currentTurnPlayerId;
          const cardCount = opp.cardCount || opp.hand.length;
          const needsUnoCallout = cardCount === 1 && !opp.saidUno;
          const oppRecentMsg = getRecentMessage(opp.name);

          return (
            <div
              key={opp.id}
              className="absolute z-20 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center select-none"
              style={{
                left: `${seat.xPercent}%`,
                top: `${seat.yPercent}%`,
              }}
            >
              {/* Comic Speech Bubble for Opponent */}
              {oppRecentMsg && (
                <div
                  className={`absolute z-40 px-3 py-1 rounded-2xl bg-slate-950/95 border-2 border-amber-400 text-amber-200 text-xs font-black shadow-2xl animate-scale-in flex items-center gap-1.5 pointer-events-none w-max max-w-[200px] xs:max-w-[240px] text-center ${
                    seat.side === 'top'
                      ? 'top-[115%] mt-1 left-1/2 -translate-x-1/2'
                      : seat.side === 'left'
                      ? 'bottom-[115%] mb-1 left-0 sm:left-1/2 translate-x-0 sm:-translate-x-1/2'
                      : 'bottom-[115%] mb-1 right-0 sm:right-auto sm:left-1/2 translate-x-0 sm:-translate-x-1/2'
                  }`}
                >
                  <span className="shrink-0 text-sm">💬</span>
                  <span className="break-words leading-tight text-amber-100 font-extrabold">{oppRecentMsg.text}</span>
                  <div
                    className={`absolute w-2.5 h-2.5 bg-slate-950 border-r-2 border-b-2 border-amber-400 rotate-45 ${
                      seat.side === 'top'
                        ? '-top-1.5 left-1/2 -translate-x-1/2 rotate-[225deg]'
                        : seat.side === 'left'
                        ? '-bottom-1.5 left-4 sm:left-1/2 sm:-translate-x-1/2'
                        : '-bottom-1.5 right-4 sm:right-auto sm:left-1/2 sm:-translate-x-1/2'
                    }`}
                  />
                </div>
              )}

              {/* Compact Seat Avatar Pod */}
              <div className="relative flex flex-col items-center">
                {/* Circular Avatar with Turn Timer Circle */}
                <div className="relative flex items-center justify-center">
                  <div
                    className={`w-9 h-9 xs:w-10 xs:h-10 rounded-full flex items-center justify-center text-lg xs:text-xl transition-all duration-300 relative z-10 ${
                      isOppTurn
                        ? 'bg-gradient-to-b from-amber-700 to-amber-950 border-2 border-amber-300 ring-2 ring-amber-400/50 shadow-[0_0_20px_rgba(251,191,36,0.9)] scale-105'
                        : 'bg-gradient-to-b from-slate-800 to-slate-950 border-2 border-slate-700/80 hover:border-slate-500 shadow-md'
                    }`}
                  >
                    <span className="drop-shadow select-none">{opp.avatar || '👤'}</span>
                  </div>

                  {/* Circular Turn Timer SVG Ring on Active Player (Barra circular perra sobre emoji) */}
                  {isOppTurn && (
                    <svg
                      className={`absolute -inset-1 w-[calc(100%+8px)] h-[calc(100%+8px)] -rotate-90 pointer-events-none z-20 ${
                        safeTurnTimeLeft <= 5 ? 'animate-pulse' : ''
                      }`}
                      viewBox="0 0 44 44"
                      style={{
                        filter:
                          safeTurnTimeLeft <= 5
                            ? 'drop-shadow(0 0 7px rgba(239, 68, 68, 0.95))'
                            : safeTurnTimeLeft <= 10
                            ? 'drop-shadow(0 0 6px rgba(249, 115, 22, 0.85))'
                            : 'drop-shadow(0 0 6px rgba(245, 158, 11, 0.85))',
                      }}
                    >
                      {/* Background track */}
                      <circle
                        cx="22"
                        cy="22"
                        r="19"
                        stroke="rgba(0, 0, 0, 0.55)"
                        strokeWidth="3.2"
                        fill="none"
                      />
                      {/* Animated glowing countdown ring */}
                      <circle
                        cx="22"
                        cy="22"
                        r="19"
                        stroke={timerStrokeColor}
                        strokeWidth="3.5"
                        strokeDasharray={oppCircumference}
                        strokeDashoffset={oppDashoffset}
                        strokeLinecap="round"
                        fill="none"
                        className="transition-all duration-1000 ease-linear"
                      />
                    </svg>
                  )}

                  {/* Connection indicator dot at bottom-left */}
                  <span
                    className={`absolute bottom-0 -left-0.5 w-2 h-2 rounded-full border border-slate-950 shadow-sm z-20 ${
                      opp.isConnected ? 'bg-emerald-400 animate-pulse' : 'bg-rose-500'
                    }`}
                    title={opp.isConnected ? 'Conectado' : 'Desconectado'}
                  />

                  {/* BOT Tag Badge at bottom-right (no cubre el contador de cartas ni la cara) */}
                  {opp.isBot && (
                    <span className="absolute -bottom-1 -right-1 px-1 py-0.2 rounded bg-indigo-600 border border-indigo-400 text-[7px] font-black text-white uppercase shadow-sm select-none z-20">
                      BOT
                    </span>
                  )}

                  {/* Contador de cartas: Insignia fija en altura (20px) en la esquina superior derecha, SIN tapar la cara */}
                  <div
                    className="absolute -top-1 -right-1.5 h-[20px] min-w-[20px] max-h-[20px] px-1 rounded-full bg-slate-950 border border-amber-400 text-amber-300 font-mono font-black text-[10px] shadow-md flex items-center justify-center whitespace-nowrap select-none z-20"
                    title={`${cardCount} cartas`}
                  >
                    {cardCount}
                  </div>
                </div>

                {/* Opponent Name underneath avatar (Full name with ellipsis) */}
                <span className="font-bold text-[9px] xs:text-[10px] text-slate-200 truncate max-w-[56px] xs:max-w-[64px] text-center tracking-tight mt-0.5 drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
                  {opp.name}
                </span>

                {/* Burbuja pequeña '¡UNO!' abajo del avatar si tiene 1 carta */}
                {cardCount === 1 && (
                  <div className="relative mt-0.5 z-30 animate-bounce">
                    <div className={`px-2 py-0.5 rounded-full font-black text-[8px] xs:text-[9px] uppercase tracking-wider shadow-md border flex items-center gap-0.5 whitespace-nowrap ${
                      opp.saidUno
                        ? 'bg-gradient-to-r from-red-600 via-rose-500 to-amber-500 border-yellow-300 text-white shadow-red-500/50'
                        : 'bg-yellow-400 text-slate-950 border-slate-950 ring-1 ring-red-500 animate-pulse'
                    }`}>
                      <span>💬</span>
                      <span>¡UNO!</span>
                    </div>
                  </div>
                )}

                {/* Active Turn Indicator (Sin contador numérico) */}
                {isOppTurn && (
                  <span className="text-[8px] xs:text-[9px] font-black text-amber-300 uppercase tracking-wider drop-shadow animate-pulse mt-0.5">
                    ⭐ Turno
                  </span>
                )}

                {/* UNO Penalty Callout Button */}
                {needsUnoCallout && (
                  <button
                    type="button"
                    onClick={() => onCallOutUno(opp.id)}
                    className="absolute -top-6 left-1/2 -translate-x-1/2 z-30 px-2 py-0.5 rounded-full bg-gradient-to-r from-rose-600 to-red-600 text-white font-black text-[8px] xs:text-[9px] uppercase tracking-wider shadow-2xl ring-2 ring-yellow-300 animate-bounce cursor-pointer flex items-center gap-0.5 whitespace-nowrap"
                    title="¡Atrapar sin decir UNO! Come 2 cartas"
                  >
                    <span>🚨</span>
                    <span>¡UNO! +2</span>
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const RectangularTableArena = CircularTableArena;
