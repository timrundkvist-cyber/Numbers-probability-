export function probability(favorableOutcomes, totalOutcomes) {
  if (
    !Number.isInteger(favorableOutcomes) ||
    !Number.isInteger(totalOutcomes) ||
    totalOutcomes <= 0 ||
    favorableOutcomes < 0 ||
    favorableOutcomes > totalOutcomes
  ) {
    throw new RangeError('Use whole-number outcomes with a positive total.');
  }

  return favorableOutcomes / totalOutcomes;
}

export function bagTotal(bag) {
  if (!bag || typeof bag !== 'object' || Array.isArray(bag)) {
    throw new TypeError('A bag must be an object of counter counts.');
  }

  const counts = Object.values(bag);
  if (counts.some((count) => !Number.isInteger(count) || count < 0)) {
    throw new RangeError('Counter counts must be non-negative whole numbers.');
  }

  return counts.reduce((total, count) => total + count, 0);
}

export function expandBag(bag) {
  bagTotal(bag);
  return Object.entries(bag).flatMap(([id, count]) => Array(count).fill(id));
}

export function simulateDraws(bag, targetId, count, random = Math.random) {
  const outcomes = expandBag(bag);
  if (outcomes.length === 0) {
    throw new RangeError('The bag needs at least one counter.');
  }
  if (typeof targetId !== 'string' || targetId.length === 0) {
    throw new TypeError('Choose a target counter.');
  }
  if (!Number.isInteger(count) || count < 0 || count > 10000) {
    throw new RangeError('Draw count must be a whole number from 0 to 10000.');
  }
  if (typeof random !== 'function') {
    throw new TypeError('Random source must be a function.');
  }

  const counts = Object.fromEntries(
    [...new Set([...Object.keys(bag), targetId])].map((id) => [id, 0])
  );

  for (let draw = 0; draw < count; draw += 1) {
    const sample = random();
    if (typeof sample !== 'number' || !Number.isFinite(sample) || sample < 0 || sample >= 1) {
      throw new RangeError('Random source must return a number from 0 up to 1.');
    }
    const outcome = outcomes[Math.floor(sample * outcomes.length)];
    counts[outcome] += 1;
  }

  return {
    counts,
    total: count,
    targetCount: counts[targetId],
    experimentalProbability: count === 0 ? 0 : probability(counts[targetId], count)
  };
}

export function formatFraction(favorableOutcomes, totalOutcomes) {
  if (
    !Number.isInteger(favorableOutcomes) ||
    !Number.isInteger(totalOutcomes) ||
    favorableOutcomes < 0 ||
    totalOutcomes < 0 ||
    favorableOutcomes > totalOutcomes
  ) {
    throw new RangeError('Use a valid fraction with whole numbers.');
  }
  if (totalOutcomes === 0) {
    return '—';
  }

  let a = favorableOutcomes;
  let b = totalOutcomes;
  while (b !== 0) {
    [a, b] = [b, a % b];
  }
  const divisor = a || 1;
  const numerator = favorableOutcomes / divisor;
  const denominator = totalOutcomes / divisor;

  if (numerator === 0) return '0';
  if (denominator === 1) return String(numerator);
  return `${numerator}/${denominator}`;
}

export function formatPercent(value) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > 1) {
    throw new RangeError('Probability must be between 0 and 1.');
  }
  return `${Math.round(value * 100)}%`;
}

export function completeLevel(progress, levelId) {
  if (typeof levelId !== 'string' || levelId.length === 0) {
    throw new TypeError('A level id is required.');
  }

  const current = progress && typeof progress === 'object' ? progress : {};
  const completed = Array.isArray(current.completedLevels)
    ? current.completedLevels.filter((id) => typeof id === 'string')
    : [];

  return {
    ...current,
    completedLevels: [...new Set([...completed, levelId])]
  };
}
