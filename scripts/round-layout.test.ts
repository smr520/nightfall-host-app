import { roundLayout } from '../src/ui/game/roundLayout';

it.each([1, 1.5, 2])('16 人圆桌在 %s 倍字号下旋转，热区始终完整且不相交', scale => {
  for (const width of [310, 440]) {
    const { positions, button, diameter } = roundLayout(16, width, scale, 0);
    expect(button).toBeGreaterThanOrEqual(48 * scale);
    expect(positions).toHaveLength(16);
    positions.forEach(({ left, top }, index) => {
      expect(Math.min(left, top)).toBeGreaterThanOrEqual(0);
      expect(Math.max(left, top) + button).toBeLessThanOrEqual(diameter);
      for (const other of positions.slice(0, index)) {
        expect(Math.max(Math.abs(other.left - left), Math.abs(other.top - top))).toBeGreaterThanOrEqual(button + 4);
      }
      expect(roundLayout(16, width, scale, index).positions[0]).toEqual(positions[index]);
    });
  }
});
