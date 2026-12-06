export function getClampedPopoverPosition(
  rect: DOMRect,
  estimatedHeight = 240,
): { x: number; y: number } {
  const margin = 12;
  const gap = 8;
  const popoverWidth = Math.min(360, window.innerWidth - margin * 2);

  const x = Math.max(
    margin,
    Math.min(window.innerWidth - popoverWidth - margin, rect.left),
  );

  const spaceBelow = window.innerHeight - rect.bottom;
  const spaceAbove = rect.top;

  let y: number;
  if (spaceBelow >= estimatedHeight + gap || spaceBelow >= spaceAbove) {
    y = Math.min(
      window.innerHeight - estimatedHeight - margin,
      rect.bottom + gap,
    );
  } else {
    y = rect.top - estimatedHeight - gap;
  }

  return {
    x,
    y: Math.max(margin, y),
  };
}
