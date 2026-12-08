import { describe, it, expect, beforeEach } from 'vitest';
import {
  calculateStats, calculateElapsedMs, formatTime, getRandomPosition, getTargetDiameter,
  readBestScore, saveBestScore
} from '../gameLogic';

describe('score calculations', () => {
  it('calculates average, fastest, slowest, misses and accuracy from actual hits', () => {
    const stats = calculateStats([100, 200, 300], 1, 30, 900);
    expect(stats.completed).toBe(3);
    expect(stats.averageMs).toBe(200);
    expect(stats.fastestMs).toBe(100);
    expect(stats.slowestMs).toBe(300);
    expect(stats.misses).toBe(1);
    expect(stats.accuracy).toBe(75);
    expect(stats.elapsedMs).toBe(900);
  });

  it('handles an empty session without division errors', () => {
    const stats = calculateStats([], 0);
    expect(stats.averageMs).toBe(0);
    expect(stats.fastestMs).toBe(0);
    expect(stats.slowestMs).toBe(0);
    expect(stats.accuracy).toBe(100);
  });

  it('formats milliseconds to three decimal places', () => {
    expect(formatTime(1234.56)).toBe('1.235s');
    expect(formatTime(0)).toBe('0.000s');
  });
});

describe('timer logic', () => {
  it('calculates elapsed time from monotonic high-resolution timestamps', () => {
    expect(calculateElapsedMs(125.25, 875.75)).toBe(750.5);
  });

  it('never returns a negative or invalid elapsed duration', () => {
    expect(calculateElapsedMs(900, 800)).toBe(0);
    expect(calculateElapsedMs(Number.NaN, 800)).toBe(0);
  });
});

describe('target positioning and difficulty', () => {
  it('keeps the complete target within the playfield bounds', () => {
    const position = getRandomPosition(300, 200, 50, () => 0.999);
    expect(position.x).toBeLessThanOrEqual(250);
    expect(position.y).toBeLessThanOrEqual(150);
    expect(position.x).toBeGreaterThanOrEqual(0);
    expect(position.y).toBeGreaterThanOrEqual(0);
  });

  it('shrinks adaptive targets as progress increases', () => {
    expect(getTargetDiameter('Adaptive', 20, 30)).toBeLessThan(getTargetDiameter('Adaptive', 0, 30));
  });
});

describe('personal best persistence', () => {
  let storage;
  beforeEach(() => {
    const data = new Map();
    storage = {
      getItem: key => data.get(key) ?? null,
      setItem: (key, value) => data.set(key, value)
    };
  });

  it('stores a first result and reads it back', () => {
    const result = saveBestScore(storage, { elapsedMs: 12000, accuracy: 98, difficulty: 'Normal' });
    expect(result.elapsedMs).toBe(12000);
    expect(readBestScore(storage).accuracy).toBe(98);
  });

  it('only replaces a personal best with a faster run', () => {
    saveBestScore(storage, { elapsedMs: 12000 });
    expect(saveBestScore(storage, { elapsedMs: 13000 }).elapsedMs).toBe(12000);
    expect(saveBestScore(storage, { elapsedMs: 11000 }).elapsedMs).toBe(11000);
  });

  it('handles malformed stored data safely', () => {
    storage.setItem('aimrush-best-v1', '{bad json');
    expect(readBestScore(storage)).toBeNull();
  });
});
