import type { AnimationObject } from 'react-native-reanimated';
import { withDecaySpring } from '../withDecaySpring';

type DecaySpringAnimation = AnimationObject<number> & {
  lastTimestamp: number;
  startTime?: number;
  moveBack?: boolean;
  toValue?: number;
  velocity: number;
  current: number;
};

const createAnimation = (
  velocity: number,
  clampRange: [number, number],
  callback?: (finished?: boolean) => void
) =>
  withDecaySpring(
    { velocity, clamp: clampRange },
    callback
  ) as unknown as DecaySpringAnimation;

const runToRest = (animation: DecaySpringAnimation, startValue: number) => {
  let now = 0;
  animation.onStart(animation, startValue, now, undefined);
  animation.velocity = animation.velocity ?? 0;
  let finished = false;
  let frames = 0;
  while (!finished && frames < 10_000) {
    now += 16;
    finished = animation.onFrame(animation, now);
    frames++;
  }
  return { finished, frames };
};

describe('withDecaySpring', () => {
  it('returns an animation object with onFrame/onStart', () => {
    const animation = createAnimation(500, [0, 100]);
    expect(typeof animation.onFrame).toBe('function');
    expect(typeof animation.onStart).toBe('function');
  });

  it('zeroes out velocities below the minimum threshold', () => {
    const animation = createAnimation(50, [0, 100]);
    expect(animation.velocity).toBe(0);
  });

  it('keeps velocities above the minimum threshold', () => {
    const animation = createAnimation(500, [0, 100]);
    expect(animation.velocity).toBe(500);
  });

  it('decays to rest inside the clamp range', () => {
    const animation = createAnimation(500, [-1000, 1000]);
    const { finished } = runToRest(animation, 0);
    expect(finished).toBe(true);
    expect(animation.current).toBeGreaterThan(0);
    expect(animation.current).toBeLessThanOrEqual(1000);
  });

  it('springs back when decay overshoots the clamp boundary', () => {
    const animation = createAnimation(2000, [-100, 100]);
    const { finished } = runToRest(animation, 0);
    expect(finished).toBe(true);
    // moveBack spring should have engaged and targeted the clamp edge
    expect(animation.moveBack).toBe(true);
    expect(animation.toValue).toBe(100);
    expect(animation.current).toBeCloseTo(100, 0);
  });

  it('springs back to the lower boundary for negative velocity', () => {
    const animation = createAnimation(-2000, [-100, 100]);
    const { finished } = runToRest(animation, 0);
    expect(finished).toBe(true);
    expect(animation.toValue).toBe(-100);
    expect(animation.current).toBeCloseTo(-100, 0);
  });
});
