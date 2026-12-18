import type { Card } from '../../lib/types';
import { cardOfTheDay, weightedCardOfTheDay } from '../../lib/cards';
import { CLASSIC_AGE, STANDARD_SETS, released } from '../../data/sets';

/**
 * Which cards HSdle plays with. The dailies are the same for everyone: their
 * pools come from the card data alone (never the menu's card pool), in a
 * fixed order, and the day picks from that.
 */

/** Card types HSdle can ask for. Heroes are left out. */
export const HSDLE_TYPES: readonly Card['type'][] = ['MINION', 'SPELL', 'WEAPON', 'LOCATION'];

/** The two dailies: Standard cards, or Classic ones (sets at least CLASSIC_AGE years old). */
export type Daily = 'standard' | 'classic';

export { CLASSIC_AGE };

export const playable = (cards: Card[]) => cards.filter((c) => HSDLE_TYPES.includes(c.type));

const standard = new Set(STANDARD_SETS);

/**
 * The cards a daily picks from, for the day `date` (YYYY-MM-DD). Classic is by
 * release year, so the pool moves forward a year each January.
 */
export function dailyPool(all: Card[], daily: Daily, date: string): Card[] {
  const year = Number(date.slice(0, 4));
  const fits =
    daily === 'standard'
      ? (c: Card) => standard.has(c.set)
      : (c: Card) => {
          const y = released(c).year;
          return y > 0 && y <= year - CLASSIC_AGE;
        };
  // dbfIds never change, so everyone has the same order (whatever order the data is in).
  return playable(all)
    .filter(fits)
    .sort((a, b) => a.dbfId - b.dbfId);
}

/**
 * How often each rarity is the daily card: the rarer, the more often (40% Legendary,
 * 30% Epic, 20% Rare, 10% Common, Free counting as Common), whatever each has in the pool.
 */
export const DAILY_RARITY_WEIGHTS: Record<string, number> = { LEGENDARY: 4, EPIC: 3, RARE: 2, COMMON: 1 };
const rarityGroup = (c: Card) => (c.rarity === 'FREE' ? 'COMMON' : c.rarity);

/** Days before this kept the old pick (every card alike), so their cards don't change. */
export const RARITY_WEIGHTED_FROM = '2026-11-26';

/** From this day on, the daily card is always a Legendary. Days before keep their cards. */
export const LEGENDARY_ONLY_FROM = '2026-12-19';

/** Today's card for a daily: the same for everyone on the same day. */
export function dailyCard(all: Card[], daily: Daily, date: string): Card | undefined {
  const pool = dailyPool(all, daily, date);
  if (!pool.length) return undefined;
  const seed = daily === 'standard' ? date : `classic:${date}`;
  if (date < RARITY_WEIGHTED_FROM) return cardOfTheDay(pool, seed);
  if (date < LEGENDARY_ONLY_FROM) return weightedCardOfTheDay(pool, seed, rarityGroup, DAILY_RARITY_WEIGHTS);
  const legendaries = pool.filter((c) => c.rarity === 'LEGENDARY');
  return cardOfTheDay(legendaries.length ? legendaries : pool, seed);
}
