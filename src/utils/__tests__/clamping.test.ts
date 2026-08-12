import { clamp, rubberBandClamp, withRubberBandClamp } from '../clamping';

describe('clamp', () => {
  it('returns the value when inside the range', () => {
    expect(clamp(5, 0, 10)).toBe(5);
  });

  it('clamps to the lower bound', () => {
    expect(clamp(-5, 0, 10)).toBe(0);
  });

  it('clamps to the upper bound', () => {
    expect(clamp(15, 0, 10)).toBe(10);
  });

  it('handles negative ranges', () => {
    expect(clamp(-20, -10, -1)).toBe(-10);
    expect(clamp(0, -10, -1)).toBe(-1);
    expect(clamp(-5, -10, -1)).toBe(-5);
  });

  it('returns the bound when value equals a bound', () => {
    expect(clamp(0, 0, 10)).toBe(0);
    expect(clamp(10, 0, 10)).toBe(10);
  });
});

describe('rubberBandClamp', () => {
  it('returns 0 for 0 overflow', () => {
    expect(rubberBandClamp(0, 0.55, 100)).toBe(0);
  });

  it('is monotonically increasing', () => {
    const a = rubberBandClamp(10, 0.55, 100);
    const b = rubberBandClamp(20, 0.55, 100);
    const c = rubberBandClamp(40, 0.55, 100);
    expect(b).toBeGreaterThan(a);
    expect(c).toBeGreaterThan(b);
  });

  it('never exceeds the dimension', () => {
    expect(rubberBandClamp(10_000, 0.55, 100)).toBeLessThan(100);
  });

  it('dampens the input (output smaller than input)', () => {
    expect(rubberBandClamp(50, 0.55, 100)).toBeLessThan(50);
  });
});

describe('withRubberBandClamp', () => {
  const limits: [number, number] = [0, 100];

  it('passes values through inside the limits', () => {
    expect(withRubberBandClamp(50, 0.55, 300, limits)).toBe(50);
    expect(withRubberBandClamp(0, 0.55, 300, limits)).toBe(0);
    expect(withRubberBandClamp(100, 0.55, 300, limits)).toBe(100);
  });

  it('dampens overscroll past the upper limit', () => {
    const result = withRubberBandClamp(150, 0.55, 300, limits);
    expect(result).toBeGreaterThan(100);
    expect(result).toBeLessThan(150);
  });

  it('dampens overscroll past the lower limit', () => {
    const result = withRubberBandClamp(-50, 0.55, 300, limits);
    expect(result).toBeLessThan(0);
    expect(result).toBeGreaterThan(-50);
  });

  it('is symmetric around the limits', () => {
    const over = withRubberBandClamp(150, 0.55, 300, limits) - 100;
    const under = -withRubberBandClamp(-50, 0.55, 300, limits);
    expect(over).toBeCloseTo(under);
  });
});
