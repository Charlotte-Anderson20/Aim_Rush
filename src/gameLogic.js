export const TOTAL_TARGETS = 30;

export const DIFFICULTIES = {
  Easy: { diameter: 58, label: 'Warm up', description: 'Large targets · relaxed pace' },
  Normal: { diameter: 42, label: 'Classic', description: 'Medium targets · balanced' },
  Hard: { diameter: 28, label: 'Precision', description: 'Small targets · sharp focus' },
  Adaptive: { diameter: 48, label: 'Adaptive', description: 'Targets shrink as you improve' }
};

export function calculateStats(hitTimes, misses, totalTargets = TOTAL_TARGETS, elapsedMs = 0) {
  const hits = hitTimes.length;
  const totalClicks = hits + misses;
  const sum = hitTimes.reduce((acc, time) => acc + time, 0);
  return {
    completed: hits,
    totalTargets,
    elapsedMs,
    averageMs: hits ? sum / hits : 0,
    fastestMs: hits ? Math.min(...hitTimes) : 0,
    slowestMs: hits ? Math.max(...hitTimes) : 0,
    misses,
    accuracy: totalClicks ? (hits / totalClicks) * 100 : 100
  };
}

export function calculateElapsedMs(startTime, endTime) {
  if (!Number.isFinite(startTime) || !Number.isFinite(endTime)) return 0;
  return Math.max(0, endTime - startTime);
}

export function formatTime(ms) {
  if (!Number.isFinite(ms) || ms < 0) return '0.000s';
  return `${(ms / 1000).toFixed(3)}s`;
}

export function getTargetDiameter(difficulty, completed, total = TOTAL_TARGETS) {
  const base = DIFFICULTIES[difficulty]?.diameter ?? DIFFICULTIES.Normal.diameter;
  if (difficulty !== 'Adaptive') return base;
  const progress = Math.min(1, completed / Math.max(1, total));
  return Math.max(20, Math.round(base - progress * 25));
}

/**
 * Returns a target's top-left coordinate, keeping its full circle inside the
 * playfield. Dimensions are CSS pixels, so the result works for mouse and touch.
 */
export function getRandomPosition(width, height, diameter, random = Math.random) {
  const maxX = Math.max(0, width - diameter);
  const maxY = Math.max(0, height - diameter);
  return {
    x: Math.floor(random() * (maxX + 1)),
    y: Math.floor(random() * (maxY + 1))
  };
}

export function readBestScore(storage, key = 'aimrush-best-v1') {
  try {
    const value = storage?.getItem(key);
    if (!value) return null;
    const parsed = JSON.parse(value);
    if (!parsed || typeof parsed.elapsedMs !== 'number' || !Number.isFinite(parsed.elapsedMs)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveBestScore(storage, score, key = 'aimrush-best-v1') {
  try {
    const current = readBestScore(storage, key);
    if (current && current.elapsedMs <= score.elapsedMs) return current;
    const record = { ...score, savedAt: new Date().toISOString() };
    storage?.setItem(key, JSON.stringify(record));
    return record;
  } catch {
    return null;
  }
}
