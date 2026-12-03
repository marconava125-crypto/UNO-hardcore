import { Card, CardColor, CardType, TauntEvent } from '../types/uno';

export const COLORS: CardColor[] = ['red', 'blue', 'green', 'yellow'];

/**
 * Creates a standard UNO deck with:
 * - Numbers 0-9
 * - Action cards: skip, reverse, draw2
 * - Wild cards: wild, wild_draw4
 * - AND the legendary +16 Card (wild_draw16) included EXACTLY ONCE per deck!
 */
export function createDeck(includePlus16: boolean = true): Card[] {
  const cards: Card[] = [];
  let idCounter = 1;

  for (const color of COLORS) {
    // 1 zero card per color
    cards.push({
      id: `c_${color}_0_${idCounter++}`,
      color,
      type: '0',
      value: 0,
    });

    // 2 of each 1-9 per color
    for (let i = 1; i <= 9; i++) {
      const typeStr = i.toString() as CardType;
      cards.push({
        id: `c_${color}_${typeStr}_a_${idCounter++}`,
        color,
        type: typeStr,
        value: i,
      });
      cards.push({
        id: `c_${color}_${typeStr}_b_${idCounter++}`,
        color,
        type: typeStr,
        value: i,
      });
    }

    // 2 skips, 2 reverses, 2 draw2 per color
    for (const action of ['skip', 'reverse', 'draw2'] as const) {
      cards.push({
        id: `c_${color}_${action}_a_${idCounter++}`,
        color,
        type: action,
        value: 20,
      });
      cards.push({
        id: `c_${color}_${action}_b_${idCounter++}`,
        color,
        type: action,
        value: 20,
      });
    }
  }

  // 4 standard Wild cards
  for (let i = 0; i < 4; i++) {
    cards.push({
      id: `c_wild_${i}_${idCounter++}`,
      color: 'wild',
      type: 'wild',
      value: 50,
    });
  }

  // 4 standard Wild Draw 4 cards
  // 4 standard Wild Draw 4 cards
  for (let i = 0; i < 4; i++) {
    cards.push({
      id: `c_wild_draw4_${i}_${idCounter++}`,
      color: 'wild',
      type: 'wild_draw4',
      value: 50,
    });
  }

  // 2 Cartas de Trueque / Intercambio de Mazo (el color se queda igual)
  for (let i = 0; i < 2; i++) {
    cards.push({
      id: `c_swap_hands_${i}_${idCounter++}`,
      color: 'wild',
      type: 'swap_hands',
      value: 40,
    });
  }

  // Special +16 cards: exactly 2 in the deck per match!
  if (includePlus16) {
    for (let i = 0; i < 2; i++) {
      cards.push({
        id: `c_legendary_plus16_${i}_${idCounter++}`,
        color: 'wild',
        type: 'wild_draw16',
        value: 100,
        isLegendary: true,
      });
    }
  }

  return shuffleDeck(cards);
}

/**
 * Fisher-Yates shuffle
 */
export function shuffleDeck<T>(array: T[]): T[] {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

/**
 * Checks if a card can be legally played given the current top card, chosen color, and chain
 */
export function isCardPlayable(
  card: Card,
  topCard: Card,
  currentColor: CardColor,
  pendingDrawCount: number
): boolean {
  if (!card || !topCard) return false;

  // If there is an active +2 / +4 / +16 accumulation chain:
  if (pendingDrawCount > 0) {
    // EXTRA RULE 2: If player has a SKIP card of the active color,
    // they can play it to deflect and pass the entire penalty to the next player!
    if (card.type === 'skip' && card.color === currentColor) {
      return true;
    }

    // EXTRA RULE 3 (Regreso de Cacota): If player has a REVERSE card of the active color,
    // they can play it to bounce and return the entire penalty back to the previous player!
    if (card.type === 'reverse' && card.color === currentColor) {
      return true;
    }

    // EXTRA RULE 1: If a +16 was thrown, the chain CANNOT be increased further!
    if (topCard.type === 'wild_draw16') {
      return false;
    }

    // Stacking chain cross-stacking (+2 -> +4 -> +2 -> +16 in any order):
    // 1. Any +4 can stack on +2 or +4
    if (card.type === 'wild_draw4') {
      return true;
    }

    // 2. Any +2 can stack on +2 or +4
    if (card.type === 'draw2') {
      return true;
    }

    // 3. Stacking +16 on any active +2 or +4 chain
    if (card.type === 'wild_draw16') {
      return true;
    }

    return false;
  }

  // Normal UNO playability:
  // Wild cards & Trueque (swap_hands) can always be played
  if (
    card.color === 'wild' ||
    card.type === 'wild' ||
    card.type === 'wild_draw4' ||
    card.type === 'wild_draw16' ||
    card.type === 'swap_hands'
  ) {
    return true;
  }

  // Match active color (e.g. chosen wild color or natural card color)
  if (card.color === currentColor) {
    return true;
  }

  // Match symbol / number / action type
  if (card.type === topCard.type) {
    return true;
  }

  return false;
}

/**
 * Formats the taunt dialogue depending on how many cards were eaten:
 * Rule 3:
 * 1 a 3: “come perro [nombre]”
 * 4 a 6: “no llenas perrita”
 * > 6: “QUE GOLOSA”
 */
export function getTauntForDrawnCards(playerName: string, count: number): TauntEvent {
  const timestamp = Date.now();
  const id = `taunt_${timestamp}_${Math.random().toString(36).substring(2, 6)}`;
  const cardWord = count === 1 ? '1 carta' : `${count} cartas`;

  if (count <= 3) {
    return {
      id,
      targetPlayerName: playerName,
      count,
      message: `¡Come perro ${playerName}! 🦴`,
      tier: 'tier1',
      timestamp,
    };
  }

  if (count <= 6) {
    return {
      id,
      targetPlayerName: playerName,
      count,
      message: `¡No llenas perrita! 🐶`,
      tier: 'tier2',
      timestamp,
    };
  }

  return {
    id,
    targetPlayerName: playerName,
    count,
    message: `¡QUE GOLOSA! 🤤💥`,
    tier: 'tier3',
    timestamp,
  };
}

/**
 * Checks if a card is an exact identical match (same color and same number/action)
 * allowing a player to rob/steal the turn out of order (Regla Jump-In).
 */
export function isCardExactMatch(card: Card, topCard: Card): boolean {
  if (!card || !topCard) return false;
  // If both cards are wild_draw4 (+4 on +4), they are identical cards!
  if (card.type === 'wild_draw4' && topCard.type === 'wild_draw4') return true;
  // If both cards are basic wild
  if (card.type === 'wild' && topCard.type === 'wild') return true;
  // If both cards are swap_hands (Trueque)
  if (card.type === 'swap_hands' && topCard.type === 'swap_hands') return true;
  // If both cards have the same color and same symbol/number
  if (card.color !== 'wild' && topCard.color !== 'wild') {
    return card.color === topCard.color && card.type === topCard.type;
  }
  return false;
}

