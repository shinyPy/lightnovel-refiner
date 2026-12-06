export interface ClampedChapterRange {
  from: number;
  to: number;
  offset: number;
  count: number;
}

export function clampChapterRange(
  fromInput: number,
  toInput: number,
  maxBatchSize = 200,
): ClampedChapterRange {
  const from = Math.max(1, fromInput);
  const to = Math.max(from, toInput);
  const count = Math.min(maxBatchSize, to - from + 1);
  return {
    from,
    to,
    offset: from - 1,
    count,
  };
}
