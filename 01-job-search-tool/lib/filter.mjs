export function matchesTitleFilter(title, { positive = [], negative = [] } = {}) {
  const lowerTitle = title.toLowerCase();
  const hasPositive =
    positive.length === 0 || positive.some((kw) => lowerTitle.includes(kw.toLowerCase()));
  const hasNegative = negative.some((kw) => lowerTitle.includes(kw.toLowerCase()));
  return hasPositive && !hasNegative;
}
