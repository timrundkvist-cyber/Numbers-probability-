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
