interface Bounds {
  top: number;
  bottom: number;
  right: number;
}

export function columnPopoverPosition(
  anchor: Bounds,
  panel: { width: number; height: number },
  viewport: { width: number; height: number },
) {
  const margin = 12;
  const gap = 5;
  const below = Math.max(0, viewport.height - anchor.bottom - gap - margin);
  const above = Math.max(0, anchor.top - gap - margin);
  const opensAbove = panel.height > below && above > below;
  const maxHeight = opensAbove ? above : below;
  return {
    left: Math.max(
      margin,
      Math.min(anchor.right - panel.width, viewport.width - panel.width - margin),
    ),
    top: opensAbove ? anchor.top - gap - Math.min(panel.height, maxHeight) : anchor.bottom + gap,
    maxHeight,
  };
}
