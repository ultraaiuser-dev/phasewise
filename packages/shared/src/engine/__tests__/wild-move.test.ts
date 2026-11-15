import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { createDeck } from '../deck.js';
import { createInitialState, applyAction } from '../reducer.js';
import { getHitOptions, validateHit } from '../validation.js';
import { getBotMove } from '../bot.js';
import { getLegalMoves } from '../hints.js';
import { Meld } from '../../types/cards.js';

const deck = createDeck();
const natural = deck.find(c => c.id === 'red-2-1')!;
const run: Meld = { id: 'run', ownerId: 'other', type: 'run', minRunValue: 1, maxRunValue: 4,
  cards: [{ cardId: 'red-1-1', representedValue: 1 }, { cardId: 'wild-1', representedValue: 2 },
    { cardId: 'red-3-1', representedValue: 3 }, { cardId: 'red-4-1', representedValue: 4 }] };
function fixture() {
  const state = createInitialState('TEST', { id: 'me', name: 'Me' });
  state.status = 'playing'; state.turnStage = 'action'; state.roundNumber = 1;
  state.players[0].hasLaidDownPhase = true;
  state.players[0].hand = [natural, deck.find(c => c.id === 'blue-12-1')!];
  state.players.push({ ...state.players[0], id: 'other', name: 'Other', hand: [], isHost: false, seatIndex: 1 });
  state.tableMelds = [run];
  const used = new Set([...run.cards.map(c => c.cardId), ...state.players[0].hand.map(c => c.id)]);
  state.drawPile = deck.filter(c => !used.has(c.id));
  return state;
}
const intent = { moveWildCardId: 'wild-1', wildDestinationValue: 5, allowRunWildMove: true };
describe('same-run Wild movement', () => {
  it('replaces exactly the matching Wild, retaining ownership and card identity', () => {
    const before = JSON.stringify(run);
    const result = validateHit(run, natural, true, intent);
    expect(result.valid).toBe(true);
    if (!result.valid) return;
    expect(result.updatedMeld.cards.map(c => [c.cardId, c.representedValue])).toEqual([
      ['red-1-1', 1], ['red-2-1', 2], ['red-3-1', 3], ['red-4-1', 4], ['wild-1', 5],
    ]);
    expect(result.updatedMeld.ownerId).toBe('other');
    expect(JSON.stringify(run)).toBe(before);
  });
  it('offers both ends where legal and only moves the Wild at the selected number', () => {
    const shifted = { ...run, minRunValue: 2, maxRunValue: 5,
      cards: run.cards.map((c, i) => ({ ...c, cardId: i === 3 ? 'wild-2' : c.cardId, representedValue: i + 2 })) };
    const three = deck.find(c => c.id === 'red-3-1')!;
    expect(getHitOptions(shifted, three, true, true)).toEqual([
      { moveWildCardId: 'wild-1', wildDestinationValue: 1 },
      { moveWildCardId: 'wild-1', wildDestinationValue: 6 },
    ]);
    expect(validateHit(shifted, three, true, { ...intent, moveWildCardId: 'wild-2', wildDestinationValue: 6 }).valid).toBe(false);
  });
  it.each([
    { ...intent, allowRunWildMove: false }, { ...intent, moveWildCardId: 'red-1-1' },
    { ...intent, wildDestinationValue: 0 }, { ...intent, wildDestinationValue: 13 },
    { ...intent, wildDestinationValue: 3 }, { ...intent, wildDestinationValue: 5.5 },
    { ...intent, moveWildCardId: 'wild-8' },
  ])('rejects an invalid move %#', option => expect(validateHit(run, natural, true, option).valid).toBe(false));
  it('requires own phase, a natural card, and a run', () => {
    expect(validateHit(run, natural, false, intent).valid).toBe(false);
    expect(validateHit(run, deck.find(c => c.type === 'skip')!, true, intent).valid).toBe(false);
    expect(validateHit(run, deck.find(c => c.type === 'wild')!, true, intent).valid).toBe(false);
    expect(validateHit({ ...run, type: 'set' }, natural, true, intent).valid).toBe(false);
    expect(getHitOptions(run, natural, true, false)).toEqual([]);
  });
  it('uses identical options for hints, bots and the reducer and conserves the deck', () => {
    const state = fixture();
    expect(getLegalMoves(state, 'me').validHits).toContainEqual({ cardId: natural.id, meldId: run.id, moveWildCardId: 'wild-1', wildDestinationValue: 5 });
    const move = getBotMove(state, 'me');
    expect(move.type).toBe('HIT_MELD');
    const result = applyAction(state, 'me', move);
    expect('state' in result).toBe(true);
    if (!('state' in result)) return;
    const ids = [...result.state.drawPile.map(c => c.id), ...result.state.discardPile.map(c => c.id),
      ...result.state.players.flatMap(p => p.hand.map(c => c.id)), ...result.state.tableMelds.flatMap(m => m.cards.map(c => c.cardId))];
    expect(ids).toHaveLength(108); expect(new Set(ids).size).toBe(108);
    expect(state.players[0].hand).toHaveLength(2);
    expect(result.state.players[0].hand).toHaveLength(1);
  });
  it('ends the round when the move empties the player’s hand', () => {
    const state = fixture(); state.drawPile.push(state.players[0].hand.pop()!);
    const result = applyAction(state, 'me', { type: 'HIT_MELD', meldId: run.id, cardId: natural.id, ...intent });
    expect('state' in result && result.state.status).toBe('round_end');
  });
  it('keeps every generated legal run contiguous and within 1–12', () => {
    fc.assert(fc.property(fc.integer({ min: 1, max: 8 }), fc.integer({ min: 0, max: 3 }), (start, index) => {
      const generated: Meld = { ...run, minRunValue: start, maxRunValue: start + 3,
        cards: Array.from({ length: 4 }, (_, i) => ({ cardId: i === index ? 'wild-1' : `red-${start + i}-1`, representedValue: start + i })) };
      const card = deck.find(c => c.id === `blue-${start + index}-1`)!;
      for (const option of getHitOptions(generated, card, true, true)) {
        const result = validateHit(generated, card, true, { ...option, allowRunWildMove: true });
        expect(result.valid).toBe(true);
        if (!result.valid) continue;
        const values = result.updatedMeld.cards.map(c => c.representedValue!);
        expect(values.every((v, i) => v >= 1 && v <= 12 && (i === 0 || v === values[i - 1] + 1))).toBe(true);
      }
    }));
  });
});
