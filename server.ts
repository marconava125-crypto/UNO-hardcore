import express from 'express';
import http from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import path from 'path';
import { fileURLToPath } from 'url';
import { Card, CardColor, CardType, GameState, Player, TauntEvent, ChatMessage, ClientAction } from './src/types/uno';
import { createDeck, isCardPlayable, isCardExactMatch, getTauntForDrawnCards, shuffleDeck } from './src/utils/deck';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const server = http.createServer(app);
const wss = new WebSocketServer({ noServer: true });

server.on('upgrade', (request, socket, head) => {
  const subprotocol = request.headers['sec-websocket-protocol'];
  if (subprotocol === 'vite-hmr' || (request.url && request.url.includes('vite'))) {
    socket.destroy();
    return;
  }

  wss.handleUpgrade(request, socket, head, (ws) => {
    wss.emit('connection', ws, request);
  });
});

app.use(express.json());

// Global process error catchers to prevent server crashes
process.on('uncaughtException', (err) => {
  console.error('[UNCAUGHT EXCEPTION PREVENTED CRASH]:', err);
});

process.on('unhandledRejection', (reason) => {
  console.error('[UNHANDLED REJECTION PREVENTED CRASH]:', reason);
});

// In-memory Room State Store on Server
interface ServerRoom {
  code: string;
  name: string;
  hostId: string;
  status: GameState['status'];
  players: Player[];
  playerOrder: string[]; // player IDs
  currentTurnIndex: number;
  direction: 1 | -1;
  drawPile: Card[];
  discardPile: Card[];
  currentColor: CardColor;
  pendingDrawCount: number;
  chainActive: boolean;
  reshuffleCount: number;
  maxReshuffles: number;
  plus16PlayedCount: number;
  roundNumber: number;
  roundWinnerId: string | null;
  matchWinnerId: string | null;
  lastWinnerId: string | null;
  activeTaunt: TauntEvent | null;
  lastActionText: string;
  chatMessages: ChatMessage[];
  clientSockets: Map<string, WebSocket>;
  botTimer: NodeJS.Timeout | null;
  tauntTimer: NodeJS.Timeout | null;
  turnTimeLeft: number;
  turnTimer: NodeJS.Timeout | null;
}

const rooms = new Map<string, ServerRoom>();

const OFFICE_BOT_NAMES = [
  { name: 'Lic. González (Jefe)', avatar: '💼' },
  { name: 'Claudia (La de RH)', avatar: '☕' },
  { name: 'Becario Brian', avatar: '💻' },
  { name: 'Ing. Chema (Sistemas)', avatar: '🥑' },
  { name: 'Paty (Finanzas)', avatar: '🍩' },
  { name: 'Lupita (Recepción)', avatar: '👔' },
];

function broadcastState(room: ServerRoom) {
  const currentTurnPlayerId = room.playerOrder[room.currentTurnIndex] || '';

  // Prepare base state
  const baseState: Omit<GameState, 'players'> = {
    roomCode: room.code,
    roomName: room.name,
    status: room.status,
    hostId: room.hostId,
    playerOrder: room.playerOrder,
    currentTurnPlayerId,
    direction: room.direction,
    topCard: room.discardPile[room.discardPile.length - 1] || { id: 'dummy', color: 'red', type: '0', value: 0 },
    currentColor: room.currentColor,
    drawPileCount: room.drawPile.length,
    discardPileCount: room.discardPile.length,
    pendingDrawCount: room.pendingDrawCount,
    chainActive: room.chainActive,
    reshuffleCount: room.reshuffleCount,
    maxReshuffles: room.maxReshuffles,
    roundNumber: room.roundNumber,
    roundWinnerId: room.roundWinnerId,
    matchWinnerId: room.matchWinnerId,
    activeTaunt: room.activeTaunt,
    lastActionText: room.lastActionText,
    chatMessages: room.chatMessages.slice(-30),
    turnTimeLeft: room.turnTimeLeft,
  };

  room.players.forEach((p) => {
    const ws = room.clientSockets.get(p.id);
    if (!ws || ws.readyState !== WebSocket.OPEN) return;

    // Send hand to the owner, mask hands for other players
    const sanitizedPlayers: Player[] = room.players.map((other) => {
      if (other.id === p.id) {
        return other;
      }
      return {
        ...other,
        hand: other.hand.map((c) => ({
          id: c.id,
          color: 'wild',
          type: '0',
          value: 0,
        })),
      };
    });

    const fullState: GameState = {
      ...baseState,
      players: sanitizedPlayers,
    };

    try {
      ws.send(JSON.stringify({
        type: 'sync_state',
        state: fullState,
        yourPlayerId: p.id,
      }));
    } catch (err) {
      console.warn(`[broadcastState] Error sending to ${p.id}:`, err);
      room.clientSockets.delete(p.id);
    }
  });
}

function triggerTaunt(room: ServerRoom, taunt: TauntEvent) {
  room.activeTaunt = taunt;
  if (room.tauntTimer) clearTimeout(room.tauntTimer);
  room.tauntTimer = setTimeout(() => {
    room.activeTaunt = null;
    broadcastState(room);
  }, 2000);
}

function reshuffleDiscardIntoDraw(room: ServerRoom): boolean {
  if (room.reshuffleCount >= room.maxReshuffles) {
    // Max 2 reshuffles reached!
    return false;
  }

  if (room.discardPile.length <= 1) {
    return false;
  }

  const topCard = room.discardPile.pop()!;

  // User rule: +16 must appear at most 2 times. If 2 +16 cards were already played,
  // remove any wild_draw16 from the reshuffled cards so it cannot be played again!
  let cardsToShuffle = [...room.discardPile];
  if ((room.plus16PlayedCount || 0) >= 2) {
    cardsToShuffle = cardsToShuffle.filter((c) => c.type !== 'wild_draw16');
  }

  const newDrawPile = shuffleDeck(cardsToShuffle);
  room.drawPile = newDrawPile;
  room.discardPile = [topCard];
  room.reshuffleCount += 1;

  room.lastActionText = `🔄 Mazo revuelto (${room.reshuffleCount}/${room.maxReshuffles} revueltas permitidas)`;
  return true;
}

function handleSuddenDeathDueToEmptyDeck(room: ServerRoom) {
  if (room.turnTimer) clearInterval(room.turnTimer);
  // Lowest card count wins the round
  let lowestCount = 999;
  let winner: Player | null = null;
  room.players.forEach((p) => {
    if (p.hand.length < lowestCount) {
      lowestCount = p.hand.length;
      winner = p;
    }
  });

  if (!winner) winner = room.players[0];
  if (!winner) {
    room.status = 'lobby';
    broadcastState(room);
    return;
  }

  winner.wins += 1;
  room.status = winner.wins >= 3 ? 'match_ended' : 'round_ended';
  room.roundWinnerId = winner.id;
  if (winner.wins >= 3) {
    room.matchWinnerId = winner.id;
  }
  room.lastActionText = `💀 ¡Mazo agotado tras 2 revueltas! Muerte súbita: Gana ${winner.name} por tener menos cartas.`;
  broadcastState(room);
}

function resetAndStartTurnTimer(room: ServerRoom) {
  if (room.turnTimer) clearInterval(room.turnTimer);
  if (room.status !== 'playing') return;

  room.turnTimeLeft = 25;

  room.turnTimer = setInterval(() => {
    if (room.status !== 'playing') {
      if (room.turnTimer) clearInterval(room.turnTimer);
      return;
    }

    room.turnTimeLeft -= 1;

    if (room.turnTimeLeft <= 0) {
      if (room.turnTimer) clearInterval(room.turnTimer);
      handleTurnTimeout(room);
    } else {
      broadcastState(room);
    }
  }, 1000);
}

function handleTurnTimeout(room: ServerRoom) {
  const currentPId = room.playerOrder[room.currentTurnIndex];
  const player = room.players.find((p) => p.id === currentPId);
  if (!player) return;

  // RULE 4: If 25 seconds run out, eat 3 cards as penalty!
  let drawnCount = 0;
  for (let i = 0; i < 3; i++) {
    if (room.drawPile.length === 0) {
      const reshuffled = reshuffleDiscardIntoDraw(room);
      if (!reshuffled) {
        handleSuddenDeathDueToEmptyDeck(room);
        return;
      }
    }
    const card = room.drawPile.pop();
    if (card) {
      player.hand.push(card);
      drawnCount++;
    }
  }

  player.cardCount = player.hand.length;
  player.saidUno = false;
  player.drawnThisTurn = 0;

  const taunt = getTauntForDrawnCards(player.name, drawnCount);
  triggerTaunt(room, taunt);

  room.lastActionText = `⏰ ¡Tiempo agotado (25s)! ${player.name} comió 3 cartas de castigo por dormirse en su turno.`;
  advanceTurn(room);
}

function advanceTurn(room: ServerRoom) {
  if (!room.playerOrder || room.playerOrder.length === 0 || room.players.length === 0) return;

  const orderLen = room.playerOrder.length;
  if (orderLen <= 0) return;

  const currentPId = room.playerOrder[room.currentTurnIndex];
  const currentPlayer = room.players.find((p) => p.id === currentPId);
  if (currentPlayer) {
    currentPlayer.drawnThisTurn = 0;
  }

  room.currentTurnIndex = (room.currentTurnIndex + room.direction + orderLen) % orderLen;

  resetAndStartTurnTimer(room);
  broadcastState(room);
  scheduleBotTurnIfNeeded(room);
}

function startNewRound(room: ServerRoom) {
  // Reset deck with exactly 2 +16 cards
  const newDeck = createDeck(true);
  room.drawPile = newDeck;
  room.discardPile = [];
  room.pendingDrawCount = 0;
  room.chainActive = false;
  room.reshuffleCount = 0;
  room.plus16PlayedCount = 0;
  room.activeTaunt = null;

  // Convert any spectators into active players for the new round
  room.players.forEach((p) => {
    p.isSpectator = false;
  });

  // Seating reshuffle:
  // Randomize all players so that seating neighbors (left and right) change every game!
  const playerIds = room.players.map((p) => p.id);
  const previousOrder = [...room.playerOrder];

  let newOrder = shuffleDeck(playerIds);
  // Ensure that seating arrangement changes from the previous round if >= 3 players
  if (playerIds.length >= 3 && previousOrder.length === playerIds.length) {
    let attempts = 0;
    while (attempts < 10 && newOrder.every((id, idx) => id === previousOrder[idx])) {
      newOrder = shuffleDeck(playerIds);
      attempts++;
    }
  }

  // If winner of previous round plays first, rotate the newly randomized circle so winner is at index 0:
  const winnerId = room.roundWinnerId || room.lastWinnerId;
  if (winnerId && newOrder.includes(winnerId)) {
    const wIdx = newOrder.indexOf(winnerId);
    newOrder = [...newOrder.slice(wIdx), ...newOrder.slice(0, wIdx)];
  }

  room.playerOrder = newOrder;

  room.currentTurnIndex = 0;
  room.direction = 1;
  room.roundWinnerId = null;
  room.lastWinnerId = winnerId;

  // Deal 7 cards to each player
  room.players.forEach((p) => {
    p.hand = room.drawPile.splice(0, 7);
    p.cardCount = p.hand.length;
    p.saidUno = false;
    p.drawnThisTurn = 0;
  });

  // Draw first top card (not a wild/draw if possible)
  let firstCard = room.drawPile.pop() || { id: 'card_init', color: 'red', type: '7', value: 7 };
  let attempts = 0;
  while ((firstCard.color === 'wild' || firstCard.type === 'draw2') && attempts < 30 && room.drawPile.length > 0) {
    room.drawPile.unshift(firstCard);
    const next = room.drawPile.pop();
    if (next) firstCard = next;
    attempts++;
  }

  room.discardPile.push(firstCard);
  room.currentColor = firstCard.color === 'wild' ? 'red' : firstCard.color;
  room.status = 'playing';
  room.roundNumber += 1;
  room.lastActionText = `🎮 ¡Ronda ${room.roundNumber} iniciada! Orden aleatorio asignado. Turno de ${room.players.find((p) => p.id === room.playerOrder[0])?.name}.`;

  broadcastState(room);
  resetAndStartTurnTimer(room);
  scheduleBotTurnIfNeeded(room);
}

function scheduleBotTurnIfNeeded(room: ServerRoom) {
  if (room.status !== 'playing') return;
  if (room.botTimer) clearTimeout(room.botTimer);

  const currentPId = room.playerOrder[room.currentTurnIndex];
  const player = room.players.find((p) => p.id === currentPId);
  if (!player || !player.isBot) return;

  const delay = Math.floor(Math.random() * 600) + 750;
  room.botTimer = setTimeout(() => {
    executeBotTurn(room, player);
  }, delay);
}

function executeBotTurn(room: ServerRoom, bot: Player) {
  if (room.status !== 'playing') return;
  const currentPId = room.playerOrder[room.currentTurnIndex];
  if (currentPId !== bot.id) return;

  const topCard = room.discardPile[room.discardPile.length - 1];

  // If there's an active chain of +2 / +4 / +16:
  if (room.pendingDrawCount > 0) {
    // Check if bot can stack or deflect with skip or reverse (Regla 1: Regreso de Cacota)
    const stackCards = bot.hand.filter((c) => isCardPlayable(c, topCard, room.currentColor, room.pendingDrawCount));
    if (stackCards.length > 0) {
      // Prioritize deflecting: reverse of matching color (regreso de cacota!) or skip, then +2, +4, +16
      const chosen =
        stackCards.find((c) => c.type === 'reverse' && c.color === room.currentColor) ||
        stackCards.find((c) => c.type === 'skip' && c.color === room.currentColor) ||
        stackCards.find((c) => c.type === 'draw2') ||
        stackCards.find((c) => c.type === 'wild_draw4') ||
        stackCards[0];
      const botChosenColor: CardColor = 'blue';
      handlePlayCard(room, bot.id, chosen.id, botChosenColor);
      return;
    } else {
      // Bot must eat the accumulated chain
      handleEatChain(room, bot.id);
      return;
    }
  }

  // Normal turn: check playable cards
  const playableCards = bot.hand.filter((c) => isCardPlayable(c, topCard, room.currentColor, 0));

  if (playableCards.length > 0) {
    // Check if bot has swap_hands and an opponent has fewer cards than the bot
    const swapCard = playableCards.find((c) => c.type === 'swap_hands');
    const opponents = room.players.filter((p) => p.id !== bot.id);
    if (swapCard && opponents.length > 0) {
      const bestTarget = opponents.reduce((prev, curr) =>
        (curr.hand.length < prev.hand.length ? curr : prev), opponents[0]
      );
      if (bestTarget && bestTarget.hand.length < bot.hand.length) {
        handlePlayCard(room, bot.id, swapCard.id, undefined, bestTarget.id);
        return;
      }
    }

    // Prefer non-wild first, unless need to change color
    const normalCards = playableCards.filter((c) => c.color !== 'wild' && c.type !== 'swap_hands');
    const chosen = normalCards.length > 0 ? normalCards[Math.floor(Math.random() * normalCards.length)] : playableCards[0];

    // Pick most frequent color in bot hand
    const colorCounts: Record<CardColor, number> = { red: 0, blue: 0, green: 0, yellow: 0, wild: 0 };
    bot.hand.forEach((c) => {
      if (c.color !== 'wild') colorCounts[c.color]++;
    });
    const bestColor = (Object.keys(colorCounts) as CardColor[])
      .filter((c) => c !== 'wild')
      .reduce((a, b) => (colorCounts[a] > colorCounts[b] ? a : b), 'red');

    // Bot says UNO if down to 1 card
    if (bot.hand.length === 2 && Math.random() > 0.15) {
      bot.saidUno = true;
    }

    handlePlayCard(room, bot.id, chosen.id, bestColor);
  } else {
    // No se puede pasar: el bot come cartas del mazo hasta que obtenga una jugable
    const botDrawStep = (attempts: number) => {
      if (room.status !== 'playing') return;
      const curId = room.playerOrder[room.currentTurnIndex];
      if (curId !== bot.id) return;

      handleDrawCard(room, bot.id);

      const newTop = room.discardPile[room.discardPile.length - 1];
      const newlyPlayable = bot.hand.filter((c) => isCardPlayable(c, newTop, room.currentColor, 0));
      if (newlyPlayable.length > 0) {
        setTimeout(() => {
          if (room.status !== 'playing') return;
          const bestColor: CardColor = 'green';
          handlePlayCard(room, bot.id, newlyPlayable[0].id, bestColor);
        }, 500);
      } else if (attempts < 5 && room.drawPile.length + room.discardPile.length > 2) {
        setTimeout(() => botDrawStep(attempts + 1), 600);
      } else {
        advanceTurn(room);
      }
    };
    setTimeout(() => botDrawStep(1), 500);
  }
}

function handleEatChain(room: ServerRoom, playerId: string) {
  const player = room.players.find((p) => p.id === playerId);
  if (!player) return;

  const countToDraw = room.pendingDrawCount;
  room.pendingDrawCount = 0;
  room.chainActive = false;

  let actualDrawn = 0;
  for (let i = 0; i < countToDraw; i++) {
    if (room.drawPile.length === 0) {
      const reshuffled = reshuffleDiscardIntoDraw(room);
      if (!reshuffled) {
        handleSuddenDeathDueToEmptyDeck(room);
        return;
      }
    }
    const card = room.drawPile.pop();
    if (card) {
      player.hand.push(card);
      actualDrawn++;
    }
  }

  player.cardCount = player.hand.length;
  player.saidUno = false;
  player.drawnThisTurn = 0;

  // Trigger funny spicy dialog based on rules:
  // 1-3: "come perro"
  // 4-6: "no llenas perrita"
  // >6: "QUE GOLOSA"
  const taunt = getTauntForDrawnCards(player.name, actualDrawn);
  triggerTaunt(room, taunt);

  room.lastActionText = `💀 ${player.name} comió ${actualDrawn} cartas de la cadena acumulada.`;
  advanceTurn(room);
}

function handleDrawCard(room: ServerRoom, playerId: string) {
  const player = room.players.find((p) => p.id === playerId);
  if (!player || player.isSpectator) return;

  const currentPId = room.playerOrder[room.currentTurnIndex];
  const isMyTurn = currentPId === playerId;

  // If there was an active pending chain and it is the player's turn, eating chain applies
  if (room.pendingDrawCount > 0 && isMyTurn) {
    handleEatChain(room, playerId);
    return;
  }

  // Draw 1 card from deck
  if (room.drawPile.length === 0) {
    const reshuffled = reshuffleDiscardIntoDraw(room);
    if (!reshuffled) {
      handleSuddenDeathDueToEmptyDeck(room);
      return;
    }
  }

  const drawn = room.drawPile.pop();
  if (!drawn) return;

  player.hand.push(drawn);
  player.cardCount = player.hand.length;
  player.drawnThisTurn += 1;
  player.saidUno = false;

  // Trigger eating taunt from card 1 to 3 immediately
  const taunt = getTauntForDrawnCards(player.name, player.drawnThisTurn);
  triggerTaunt(room, taunt);

  room.lastActionText = `🃏 ${player.name} comió 1 carta (lleva ${player.drawnThisTurn} comida${player.drawnThisTurn > 1 ? 's' : ''}).`;
  broadcastState(room);
}

function handlePlayCard(
  room: ServerRoom,
  playerId: string,
  cardId: string,
  chosenColor?: CardColor,
  targetPlayerId?: string
) {
  const currentPId = room.playerOrder[room.currentTurnIndex];
  const isMyTurn = currentPId === playerId;

  const player = room.players.find((p) => p.id === playerId);
  if (!player || player.isSpectator) return;

  const cardIndex = player.hand.findIndex((c) => c.id === cardId);
  if (cardIndex === -1) return;

  const card = player.hand[cardIndex];
  const topCard = room.discardPile[room.discardPile.length - 1];

  let isJumpIn = false;
  if (!isMyTurn) {
    // Jump-In rule: if player has exact identical card (same color & value/type), they can steal the turn!
    if (isCardExactMatch(card, topCard)) {
      isJumpIn = true;
      const jumpIndex = room.playerOrder.indexOf(playerId);
      if (jumpIndex !== -1) {
        room.currentTurnIndex = jumpIndex;
      }
    } else {
      return; // Out of turn and not identical
    }
  } else {
    if (!isCardPlayable(card, topCard, room.currentColor, room.pendingDrawCount)) {
      return;
    }
  }

  // Remove card from player hand
  player.hand.splice(cardIndex, 1);
  player.cardCount = player.hand.length;
  player.drawnThisTurn = 0;
  room.discardPile.push(card);

  // Set new current color ("el color se queda igual" para Trueque/swap_hands)
  if (card.type === 'swap_hands') {
    // Intact: el color de la mesa NO cambia
  } else if (card.color === 'wild') {
    room.currentColor = chosenColor || 'red';
  } else {
    room.currentColor = card.color;
  }

  // If Jump-In was triggered, notify everyone with celebratory taunt
  if (isJumpIn) {
    triggerTaunt(room, {
      id: `taunt_jump_${Date.now()}`,
      targetPlayerName: player.name,
      count: 0,
      message: `¡ROBO DE TURNO! ⚡`,
      tier: 'robo_turno',
      timestamp: Date.now(),
    });
  }

  // Stacking logic & Action cards:
  let extraTurnAdvance = 1;

  if (card.type === 'draw2') {
    room.pendingDrawCount += 2;
    room.chainActive = true;
    room.lastActionText = `💩 ¡Ahí va la cacota! ${player.name} tiró +2. Cadena: +${room.pendingDrawCount}`;
    triggerTaunt(room, {
      id: `taunt_cacota_${Date.now()}`,
      targetPlayerName: player.name,
      count: room.pendingDrawCount,
      message: `¡AHÍ VA LA CACOTA! 💩🔥`,
      tier: 'cacota',
      timestamp: Date.now(),
    });
  } else if (card.type === 'wild_draw4') {
    room.pendingDrawCount += 4;
    room.chainActive = true;
    room.lastActionText = `💩 ¡Ahí va la cacota! ${player.name} tiró +4. Cadena: +${room.pendingDrawCount}`;
    triggerTaunt(room, {
      id: `taunt_cacota_${Date.now()}`,
      targetPlayerName: player.name,
      count: room.pendingDrawCount,
      message: `¡AHÍ VA LA CACOTA! 💩🔥`,
      tier: 'cacota',
      timestamp: Date.now(),
    });
  } else if (card.type === 'wild_draw16') {
    // Legendary +16 card (máximo 2 por partida)
    room.plus16PlayedCount = (room.plus16PlayedCount || 0) + 1;
    room.pendingDrawCount += 16;
    room.chainActive = true;
    room.lastActionText = `⚡💥 ¡${player.name.toUpperCase()} LANZÓ LA CARTA MÍTICA +16! (${room.plus16PlayedCount}/2 permitidas). CADENA ACUMULADA: +${room.pendingDrawCount} CARTAS!`;
    triggerTaunt(room, {
      id: `taunt_cacota_${Date.now()}`,
      targetPlayerName: player.name,
      count: room.pendingDrawCount,
      message: `¡CACOTA MÍTICA! ⚡💩`,
      tier: 'cacota',
      timestamp: Date.now(),
    });
  } else if (card.type === 'swap_hands') {
    // REGLA 2: Carta para intercambiar el mazo con un jugador a tu elección (el color se queda igual)
    // REGLA GANADORA: Si te quedaba una carta y juegas Trueque, ¡GANAS LA PARTIDA sin intercambiar el mazo!
    if (player.hand.length === 0) {
      room.lastActionText = `🏆 ¡${player.name} tiró su última carta (Trueque) y ganó la ronda!`;
    } else {
      let target = room.players.find((p) => p.id === targetPlayerId && p.id !== player.id && !p.isSpectator);
      if (!target) {
        const others = room.players.filter((p) => p.id !== player.id && !p.isSpectator);
        if (others.length > 0) {
          others.sort((a, b) => a.hand.length - b.hand.length);
          target = others[0];
        }
      }

      if (target) {
        const tempHand = player.hand;
        player.hand = target.hand;
        target.hand = tempHand;

        player.cardCount = player.hand.length;
        target.cardCount = target.hand.length;

        player.saidUno = false;
        target.saidUno = false;

        room.lastActionText = `🔄🤝 ¡TRUEQUE! ${player.name} intercambió su mazo (${player.cardCount} cartas) con ${target.name} (${target.cardCount} cartas). ¡El color sigue siendo ${room.currentColor.toUpperCase()}!`;

        triggerTaunt(room, {
          id: `taunt_swap_${Date.now()}`,
          targetPlayerName: target.name,
          count: player.cardCount,
          message: `¡CAMBIO DE MAZO! 🔄🤝`,
          tier: 'intercambio_manos',
          timestamp: Date.now(),
        });
      }
    }
  } else if (card.type === 'skip') {
    triggerTaunt(room, {
      id: `taunt_skip_${Date.now()}`,
      targetPlayerName: player.name,
      count: 0,
      message: `¡ÁNDALE POR PERRO! 🐶🦴`,
      tier: 'andale_perro',
      timestamp: Date.now(),
    });
    if (room.pendingDrawCount > 0) {
      // RULE 2: If someone throws a draw chain, a matching skip deflects the entire penalty to the next player!
      extraTurnAdvance = 1;
      room.lastActionText = `🛡️ ¡${player.name} usó un Salto ${card.color.toUpperCase()} y le desvió el castigo (+${room.pendingDrawCount}) al siguiente!`;
    } else {
      extraTurnAdvance = 2; // Skip next player
      room.lastActionText = `🚫 ${player.name} saltó el turno del siguiente jugador.`;
    }
  } else if (card.type === 'reverse') {
    room.direction = (room.direction * -1) as 1 | -1;
    if (room.pendingDrawCount > 0) {
      // REGLA 1 (Regreso de Cacota): ¡Si tengo un regreso del mismo color del castigo puedo regresarlo al jugador anterior!
      extraTurnAdvance = 1;
      room.lastActionText = `🔄💩 ¡REGRESO DE CACOTA! ${player.name} tiró Reversa ${card.color.toUpperCase()} y le devolvió las +${room.pendingDrawCount} cartas de castigo a quien se las tiró!`;
      triggerTaunt(room, {
        id: `taunt_regreso_cacota_${Date.now()}`,
        targetPlayerName: player.name,
        count: room.pendingDrawCount,
        message: `¡REGRESO DE CACOTA! 🔄💩`,
        tier: 'regreso_cacota',
        timestamp: Date.now(),
      });
    } else {
      if (room.players.length === 2) {
        extraTurnAdvance = 2; // In 2-player UNO, reverse acts as skip
      }
      room.lastActionText = `🔁 ${player.name} cambió el sentido de la ronda.`;
    }
  } else {
    room.lastActionText = `✨ ${player.name} jugó ${card.color.toUpperCase()} ${card.type}.`;
  }

  // Check if player won the round (emptied hand)
  if (player.hand.length === 0) {
    if (room.turnTimer) clearInterval(room.turnTimer);
    player.wins += 1;
    room.roundWinnerId = player.id;
    room.lastWinnerId = player.id;
    if (player.wins >= 3) {
      room.status = 'match_ended';
      room.matchWinnerId = player.id;
      room.lastActionText = `🏆 ¡${player.name.toUpperCase()} HA ALCANZADO 3 VICTORIAS Y ES EL CAMPEÓN ABSOLUTO DE LA OFICINA!`;
    } else {
      room.status = 'round_ended';
      room.lastActionText = `🎉 ¡${player.name} ganó la ronda! Victorias: ${player.wins}/3.`;
    }
    broadcastState(room);
    return;
  }

  // Uno check: If player has 1 card left and didn't say UNO, they might be caught
  if (player.hand.length === 1 && !player.saidUno) {
    // Will give other players a window to call out
  }

  // Advance turn
  const orderLen = room.playerOrder.length;
  if (orderLen > 0) {
    room.currentTurnIndex = (room.currentTurnIndex + room.direction * extraTurnAdvance + orderLen * 10) % orderLen;
  }

  resetAndStartTurnTimer(room);
  broadcastState(room);
  scheduleBotTurnIfNeeded(room);
}

function handleClientAction(room: ServerRoom, ws: WebSocket, action: ClientAction, playerId: string) {
  switch (action.type) {
    case 'start_game': {
      if (room.hostId === playerId && (room.status === 'lobby' || room.status === 'match_ended')) {
        // Reset player wins if starting from fresh match
        if (room.status === 'match_ended') {
          room.players.forEach((p) => (p.wins = 0));
          room.roundNumber = 0;
          room.matchWinnerId = null;
        }
        startNewRound(room);
      }
      break;
    }
    case 'next_round': {
      if (room.status === 'round_ended') {
        startNewRound(room);
      }
      break;
    }
    case 'reset_match': {
      room.players.forEach((p) => (p.wins = 0));
      room.roundNumber = 0;
      room.matchWinnerId = null;
      room.roundWinnerId = null;
      room.lastWinnerId = null;
      room.playerOrder = shuffleDeck(room.players.map((p) => p.id));
      room.status = 'lobby';
      room.lastActionText = '🔄 Partida reiniciada. Asientos y turnos rebarajados.';
      broadcastState(room);
      break;
    }
    case 'play_card': {
      handlePlayCard(room, playerId, action.cardId, action.chosenColor, action.targetPlayerId);
      break;
    }
    case 'jump_in': {
      handlePlayCard(room, playerId, action.cardId);
      break;
    }
    case 'draw_card': {
      handleDrawCard(room, playerId);
      break;
    }
    case 'say_uno': {
      const p = room.players.find((pl) => pl.id === playerId);
      if (p && !p.isSpectator) {
        // REGLA: Si alguien dice UNO por error teniendo 2 cartas, ¡come 1 carta de penalización!
        if (p.hand.length === 2) {
          if (room.drawPile.length === 0) reshuffleDiscardIntoDraw(room);
          const drawn = room.drawPile.pop();
          if (drawn) {
            p.hand.push(drawn);
            p.cardCount = p.hand.length;
          }
          p.saidUno = false;
          room.lastActionText = `🚨 ¡FALSO UNO! ${p.name} dijo UNO por error teniendo 2 cartas. Come 1 carta de penalización.`;
          triggerTaunt(room, {
            id: `taunt_falsouno_${Date.now()}`,
            targetPlayerName: p.name,
            count: 1,
            message: `¡FALSO UNO! 🤡`,
            subtitle: `${p.name} cantó victoria con 2 cartas (+1 carta)`,
            tier: 'tier1',
            timestamp: Date.now(),
          });
          broadcastState(room);
          break;
        }

        // Si tiene 1 carta legítima, canta UNO con éxito
        if (p.hand.length === 1) {
          p.saidUno = true;
          room.lastActionText = `📢 ¡${p.name} GRITÓ ¡¡¡UNO!!!`;
          broadcastState(room);
        }
      }
      break;
    }
    case 'call_out_uno': {
      const target = room.players.find((pl) => pl.id === action.targetPlayerId);
      if (target && target.hand.length === 1 && !target.saidUno) {
        // Penalty: draw 2 cards!
        for (let i = 0; i < 2; i++) {
          if (room.drawPile.length === 0) reshuffleDiscardIntoDraw(room);
          const c = room.drawPile.pop();
          if (c) target.hand.push(c);
        }
        target.cardCount = target.hand.length;
        const taunt = getTauntForDrawnCards(target.name, 2);
        triggerTaunt(room, taunt);
        room.lastActionText = `🚨 ¡Atraparon a ${target.name} sin decir ¡UNO! Come 2 cartas de penalización.`;
        broadcastState(room);
      }
      break;
    }
    case 'add_bot': {
      if (room.players.length >= 6) return;
      const botProfile = OFFICE_BOT_NAMES[room.players.filter((p) => p.isBot).length % OFFICE_BOT_NAMES.length];
      const botId = `bot_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
      const newBot: Player = {
        id: botId,
        name: action.botName || botProfile.name,
        avatar: botProfile.avatar,
        hand: [],
        cardCount: 0,
        wins: 0,
        isBot: true,
        saidUno: false,
        isConnected: true,
        drawnThisTurn: 0,
      };
      room.players.push(newBot);
      room.playerOrder.push(botId);
      room.lastActionText = `🤖 Se unió ${newBot.name} a la sala.`;
      broadcastState(room);
      break;
    }
    case 'remove_player': {
      if (room.hostId === playerId && action.playerId !== room.hostId) {
        room.players = room.players.filter((p) => p.id !== action.playerId);
        room.playerOrder = room.playerOrder.filter((id) => id !== action.playerId);
        room.clientSockets.delete(action.playerId);
        if (room.currentTurnIndex >= room.playerOrder.length) {
          room.currentTurnIndex = 0;
        }
        broadcastState(room);
      }
      break;
    }
    case 'shuffle_order': {
      // Rule 5: explicit randomize order
      room.playerOrder = shuffleDeck(room.players.map((p) => p.id));
      room.currentTurnIndex = 0;
      room.lastActionText = `🔀 ¡Asientos cambiados! Ahora tienes diferentes colegas a tu alrededor.`;
      broadcastState(room);
      scheduleBotTurnIfNeeded(room);
      break;
    }
    case 'leave_room': {
      const leavingPlayer = room.players.find((p) => p.id === playerId);
      room.players = room.players.filter((p) => p.id !== playerId);
      room.playerOrder = room.playerOrder.filter((id) => id !== playerId);
      room.clientSockets.delete(playerId);
      if (room.hostId === playerId) {
        const nextHuman = room.players.find((p) => !p.isBot);
        room.hostId = nextHuman ? nextHuman.id : (room.players[0]?.id || '');
      }
      if (room.currentTurnIndex >= room.playerOrder.length && room.playerOrder.length > 0) {
        room.currentTurnIndex = 0;
      }
      room.lastActionText = `🚪 ${leavingPlayer?.name || 'Un jugador'} salió de la sala.`;
      broadcastState(room);
      break;
    }
    case 'send_chat': {
      const sender = room.players.find((p) => p.id === playerId);
      if (sender && action.text.trim()) {
        const newMsg: ChatMessage = {
          id: `msg_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
          senderName: sender.name,
          senderAvatar: sender.avatar,
          text: action.text.trim().slice(0, 150),
          timestamp: Date.now(),
        };
        room.chatMessages.push(newMsg);
        broadcastState(room);
      }
      break;
    }
  }
}

wss.on('connection', (ws) => {
  let boundRoomCode: string | null = null;
  let boundPlayerId: string | null = null;

  ws.on('message', (data) => {
    try {
      const msg = JSON.parse(data.toString()) as ClientAction;
      if (msg.type === 'join_room') {
        const code = (msg.roomCode || 'SALA-CAOS').toUpperCase().trim();
        boundRoomCode = code;

        let room = rooms.get(code);
        if (!room) {
          room = {
            code,
            name: msg.roomName || `Sala ${code}`,
            hostId: '',
            status: 'lobby',
            players: [],
            playerOrder: [],
            currentTurnIndex: 0,
            direction: 1,
            drawPile: [],
            discardPile: [],
            currentColor: 'red',
            pendingDrawCount: 0,
            chainActive: false,
            reshuffleCount: 0,
            maxReshuffles: 2,
            plus16PlayedCount: 0,
            roundNumber: 0,
            roundWinnerId: null,
            matchWinnerId: null,
            lastWinnerId: null,
            activeTaunt: null,
            lastActionText: '🔥 ¡Bienvenidos a CAOS +16!',
            chatMessages: [],
            clientSockets: new Map(),
            botTimer: null,
            tauntTimer: null,
            turnTimeLeft: 25,
            turnTimer: null,
          };
          rooms.set(code, room);
        }

        const incomingPlayerId = msg.playerId || boundPlayerId;
        let player = incomingPlayerId ? room.players.find((p) => p.id === incomingPlayerId) : null;

        // CRITICAL PROTECTION:
        // If a player was found by ID, but that player ALREADY has an active open WebSocket
        // connection from another tab/device, DO NOT kick out the active player!
        // Treat this new connection as a distinct new player.
        if (player) {
          const activeSocket = room.clientSockets.get(player.id);
          if (activeSocket && activeSocket.readyState === WebSocket.OPEN && activeSocket !== ws) {
            player = null;
          }
        }

        if (!player) {
          if (room.players.length >= 6) {
            ws.send(JSON.stringify({
              type: 'error',
              message: 'La sala ya tiene el cupo máximo de 6 jugadores.',
            }));
            return;
          }
          const playerId = `p_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
          boundPlayerId = playerId;
          
          // REGLA ESPECTADOR: Si la partida ya empezó (playing, round_ended, etc.),
          // entra como espectador legal: sin cartas y sin alterar el orden de turnos en curso
          const isGameAlreadyStarted = room.status !== 'lobby';
          player = {
            id: playerId,
            name: msg.playerName || 'Jugador Anónimo',
            avatar: msg.avatar || '💼',
            hand: [],
            cardCount: 0,
            wins: 0,
            isBot: false,
            isSpectator: isGameAlreadyStarted,
            saidUno: false,
            isConnected: true,
            drawnThisTurn: 0,
          };
          room.players.push(player);

          if (!isGameAlreadyStarted) {
            room.playerOrder.push(playerId);
          } else {
            room.lastActionText = `👁️ ${player.name} entró como espectador (entrará a jugar en la siguiente ronda).`;
          }
        } else {
          // Reconnecting existing player (e.g. mobile player returning from WhatsApp)
          player.name = msg.playerName || player.name;
          player.avatar = msg.avatar || player.avatar;
          player.isConnected = true;
          boundPlayerId = player.id;
        }

        const validPlayerId = player.id;
        boundPlayerId = validPlayerId;

        if (!room.hostId) {
          room.hostId = validPlayerId;
        }

        room.clientSockets.set(validPlayerId, ws);
        broadcastState(room);
        return;
      }

      if (boundRoomCode && boundPlayerId) {
        const room = rooms.get(boundRoomCode);
        if (room) {
          handleClientAction(room, ws, msg, boundPlayerId);
        }
      }
    } catch (err) {
      console.error('Error handling WS message:', err);
    }
  });

  ws.on('close', () => {
    if (boundRoomCode && boundPlayerId) {
      const room = rooms.get(boundRoomCode);
      if (room) {
        const player = room.players.find((p) => p.id === boundPlayerId);
        if (player) {
          player.isConnected = false;
        }
        room.clientSockets.delete(boundPlayerId);
        // If all humans left and room in lobby, cleanup after some time
        broadcastState(room);
      }
    }
  });
});

// Setup Vite middlewares in development or static serve in production
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, 'dist')));
    app.get('*', (req, res) => {
      res.sendFile(path.join(__dirname, 'dist', 'index.html'));
    });
  }

  const PORT = 3000;
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`CAOS +16 Server running on port ${PORT}`);
  });
}

startServer();
