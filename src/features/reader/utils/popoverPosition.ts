export function getClampedPopoverPosition(
  rect: DOMRect,
  bottomMargin = 250,
): { x: number; y: number } {
  return {
    x: Math.min(window.innerWidth - 372, Math.max(12, rect.left)),
    y: Math.max(12, Math.min(window.innerHeight - bottomMargin, rect.bottom + 8)),
  };
}
