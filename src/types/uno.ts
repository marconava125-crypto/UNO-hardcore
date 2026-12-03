export type CardColor = 'red' | 'blue' | 'green' | 'yellow' | 'wild';

export type CardType =
  | '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9'
  | 'skip'
  | 'reverse'
  | 'draw2'
  | 'wild'
  | 'wild_draw4'
  | 'wild_draw16'
  | 'swap_hands';

export interface Card {
  id: string;
  color: CardColor;
  type: CardType;
  value: number; // for scoring / points
  isLegendary?: boolean; // For the +16 special card
}

export interface Player {
  id: string;
  name: string;
  avatar: string;
  hand: Card[];
  cardCount: number;
  wins: number; // Max 3 wins to win the match
  isBot: boolean;
  saidUno: boolean;
  isConnected: boolean;
  drawnThisTurn: number; // How many cards drawn in the current turn
  isSpectator?: boolean; // When entering a game already in progress
}

export interface TauntEvent {
  id: string;
  targetPlayerName: string;
  count: number;
  message: string;
  subtitle?: string;
  tier: 'tier1' | 'tier2' | 'tier3' | 'cacota' | 'andale_perro' | 'robo_turno' | 'regreso_cacota' | 'intercambio_manos';
  timestamp: number;
}

export interface ChatMessage {
  id: string;
  senderName: string;
  senderAvatar: string;
  text: string;
  timestamp: number;
  isSystem?: boolean;
}

export type GameStatus = 'lobby' | 'playing' | 'round_ended' | 'match_ended';

export interface GameState {
  roomCode: string;
  roomName: string;
  status: GameStatus;
  hostId: string;
  players: Player[];
  playerOrder: string[]; // List of player IDs in current turn order
  currentTurnPlayerId: string;
  direction: 1 | -1; // 1: clockwise, -1: counter-clockwise
  topCard: Card;
  currentColor: CardColor;
  drawPileCount: number;
  discardPileCount: number;
  pendingDrawCount: number; // Accumulated +2 / +4 / +16 chain
  chainActive: boolean; // Stacking chain is underway
  reshuffleCount: number; // Times deck has been reshuffled from discard pile
  maxReshuffles: number; // 2
  roundNumber: number;
  roundWinnerId: string | null;
  matchWinnerId: string | null;
  activeTaunt: TauntEvent | null;
  lastActionText: string;
  chatMessages: ChatMessage[];
  turnTimeLeft: number;
}

export type ClientAction =
  | { type: 'join_room'; roomCode: string; roomName?: string; playerName: string; avatar: string; playerId?: string }
  | { type: 'start_game' }
  | { type: 'play_card'; cardId: string; chosenColor?: CardColor; targetPlayerId?: string }
  | { type: 'jump_in'; cardId: string } // Steal turn with identical card!
  | { type: 'draw_card' } // Draw one card
  | { type: 'say_uno' }
  | { type: 'call_out_uno'; targetPlayerId: string }
  | { type: 'add_bot'; botName?: string }
  | { type: 'remove_player'; playerId: string }
  | { type: 'next_round' }
  | { type: 'reset_match' }
  | { type: 'send_chat'; text: string }
  | { type: 'shuffle_order' } // Explicit reshuffle of seating order
  | { type: 'leave_room' };

export type ServerMessage =
  | { type: 'sync_state'; state: GameState; yourPlayerId: string }
  | { type: 'card_drawn'; playerId: string; card?: Card; newCount: number }
  | { type: 'taunt_triggered'; taunt: TauntEvent }
  | { type: 'error'; message: string };
