export function roundLayout(count: number, width: number, fontScale: number, offset: number) {
  const button = Math.ceil(48 * Math.max(1, fontScale));
  // A chord must fit two half-diagonals, even when adjacent seats are diagonal.
  const diameter = Math.max(width, button + Math.ceil((button + 4) * Math.SQRT2 / Math.sin(Math.PI / count)));
  const radius = (diameter - button) / 2;
  const positions = Array.from({ length: count }, (_, i) => {
    const angle = ((i + offset) % count) * 2 * Math.PI / count;
    return { left: radius * (1 + Math.sin(angle)), top: radius * (1 - Math.cos(angle)) };
  });
  return { button, diameter, radius, positions };
}
