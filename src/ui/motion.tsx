import React, { createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, StyleSheet, type PressableProps } from 'react-native';
import { motionTokens } from '../theme';

export const motionEnabled = process.env.NODE_ENV !== 'test';
const standard = Easing.bezier(0.2, 0, 0, 1);
const decelerate = Easing.bezier(0, 0, 0.2, 1);
const accelerate = Easing.bezier(0.4, 0, 1, 1);
export const pageDuration = motionTokens.base;
export const motionTiming = {
  press: motionTokens.instant,
  release: motionTokens.fast,
  page: pageDuration,
  tab: motionTokens.fast,
  stage: motionTokens.base,
  sheetIn: motionTokens.slow,
  sheetOut: 220, feedback: motionTokens.exit, reduced: 100, hold: 1600, halfBreath: 500,
} as const;
export type PageMotion = 'slide' | 'fade' | 'tab' | 'stage';
const ReduceMotion = createContext(true);

/** Default to stillness until the OS preference is known; only one native subscription. */
export function MotionProvider({ children }: { children: React.ReactNode }) {
  const [reduce, setReduce] = useState(true);
  useEffect(() => {
    if (!motionEnabled) return;
    let active = true;
    let eventReceived = false;
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', value => {
      eventReceived = true;
      if (active) setReduce(value);
    });
    AccessibilityInfo.isReduceMotionEnabled().then(value => {
      if (active && !eventReceived) setReduce(value);
    }).catch(() => {});
    return () => { active = false; subscription.remove(); };
  }, []);
  return <ReduceMotion.Provider value={reduce}>{children}</ReduceMotion.Provider>;
}

export function useReduceMotion() { return useContext(ReduceMotion); }
export const useMotion = useReduceMotion;

/** Animate only the changed value, never its surrounding list. */
export function useValueCue(key: string | number, enabled = true) {
  const reduce = useMotion();
  const [value] = useState(() => new Animated.Value(1));
  const previous = useRef(key);
  useLayoutEffect(() => {
    const changed = previous.current !== key;
    previous.current = key;
    value.setValue(1);
    if (!enabled || !changed || !motionEnabled) return;
    value.setValue(0.62);
    const animation = timing(value, 1, reduce ? motionTiming.reduced : motionTiming.feedback, decelerate);
    animation.start();
    return () => animation.stop();
  }, [enabled, key, reduce, value]);
  return { opacity: value, transform: reduce ? [] : [{ scale: value.interpolate({ inputRange: [0.62, 1], outputRange: [0.92, 1] }) }] };
}

export function useClockBreath(active: boolean) {
  const reduce = useMotion();
  const [opacity] = useState(() => new Animated.Value(1));
  useLayoutEffect(() => {
    opacity.setValue(1);
    if (!motionEnabled || !active || reduce) return;
    const loop = Animated.loop(Animated.sequence([timing(opacity, 0.62, motionTiming.halfBreath), timing(opacity, 1, motionTiming.halfBreath)]));
    loop.start();
    return () => loop.stop();
  }, [active, reduce, opacity]);
  return { opacity };
}

export function useDawnLight(night: boolean) {
  const reduce = useMotion();
  const previous = useRef(night);
  const [opacity] = useState(() => new Animated.Value(1));
  useLayoutEffect(() => {
    const dawn = previous.current && !night;
    previous.current = night;
    opacity.setValue(1);
    if (!motionEnabled || !dawn) return;
    opacity.setValue(0.86);
    const animation = timing(opacity, 1, reduce ? motionTiming.reduced : motionTokens.slow);
    animation.start();
    return () => animation.stop();
  }, [night, opacity, reduce]);
  return { opacity };
}

export function SuccessCue({ children, onDone }: { children: React.ReactNode; onDone: () => void }) {
  const reduce = useMotion();
  const [value] = useState(() => new Animated.Value(1));
  useEffect(() => {
    if (!motionEnabled) return;
    value.setValue(0);
    const duration = reduce ? motionTiming.reduced : motionTiming.feedback;
    const animation = Animated.sequence([timing(value, 1, duration), Animated.delay(motionTiming.hold), timing(value, 0, duration, accelerate)]);
    animation.start(({ finished }) => { if (finished) onDone(); });
    return () => animation.stop();
  }, [onDone, reduce, value]);
  return <Animated.View style={{ opacity: value, transform: reduce ? [] : [{ translateY: value.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) }] }}>{children}</Animated.View>;
}

function timing(value: Animated.Value, toValue: number, duration: number, easing = standard) {
  return Animated.timing(value, { toValue, duration, easing, useNativeDriver: true, isInteraction: false });
}

export function useAnimatedScalar(target: number, duration: number = motionTiming.tab) {
  const [value] = useState(() => new Animated.Value(target));
  const reduce = useReduceMotion();
  useEffect(() => {
    value.stopAnimation();
    if (!motionEnabled || reduce) { value.setValue(target); return; }
    const animation = timing(value, target, duration);
    animation.start();
    return () => animation.stop();
  }, [target, duration, reduce, value]);
  return value;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

/** Interruptible native press feedback without a wrapper changing the layout or hit area. */
export function MotionPressable({ style, onPressIn, onPressOut, disabled, popSelected = false, ...props }: PressableProps & { popSelected?: boolean }) {
  const [pressed, setPressed] = useState(false);
  const [scale] = useState(() => new Animated.Value(1));
  const reduce = useReduceMotion();
  const animation = useRef<Animated.CompositeAnimation | null>(null);
  const [pop] = useState(() => new Animated.Value(1));
  const wasSelected = useRef(popSelected);
  useLayoutEffect(() => {
    const selectedNow = popSelected && !wasSelected.current;
    wasSelected.current = popSelected;
    pop.setValue(1);
    if (!motionEnabled || reduce || !selectedNow) return;
    const pulse = Animated.sequence([timing(pop, 1.04, motionTiming.press), timing(pop, 1, motionTiming.press)]);
    pulse.start();
    return () => pulse.stop();
  }, [popSelected, pop, reduce]);
  useEffect(() => () => animation.current?.stop(), []);
  useEffect(() => {
    if (disabled || reduce) { animation.current?.stop(); scale.setValue(1); }
  }, [disabled, reduce, scale]);
  const move = (down: boolean) => {
    setPressed(down);
    animation.current?.stop();
    if (!motionEnabled || reduce || disabled) { scale.setValue(1); return; }
    animation.current = Animated.timing(scale, {
      toValue: down ? 0.98 : 1,
      duration: down ? motionTiming.press : motionTiming.release,
      easing: standard,
      useNativeDriver: true,
    });
    animation.current.start();
  };
  const resolvedStyle = typeof style === 'function' ? style({ pressed }) : style;
  const transform = StyleSheet.flatten(resolvedStyle)?.transform;
  const selected = props.accessibilityState?.selected;
  const webState = Platform.OS === 'web' && selected !== undefined
    ? props.accessibilityRole === 'button' ? { 'aria-pressed': selected } : { 'aria-selected': selected }
    : {};
  return <AnimatedPressable {...props} {...webState} disabled={disabled}
    onPressIn={event => { move(true); onPressIn?.(event); }}
    onPressOut={event => { move(false); onPressOut?.(event); }}
    style={[resolvedStyle, { transform: [...(Array.isArray(transform) ? transform : []), { scale: popSelected ? pop : scale }] }]} />;
}

/** First paint is immediate. Peer tabs fade; wizard steps may keep a small directional hint. */
export function usePageEnter(pageKey: string, direction: number, motion: PageMotion = 'slide') {
  const [progress] = useState(() => new Animated.Value(1));
  const previousKey = useRef(pageKey);
  const reduce = useReduceMotion();
  useLayoutEffect(() => {
    const changed = previousKey.current !== pageKey;
    previousKey.current = pageKey;
    progress.stopAnimation();
    if (!motionEnabled || motion === 'tab' || !changed) { progress.setValue(1); return; }
    progress.setValue(0);
    const animation = timing(progress, 1, reduce ? motionTiming.reduced : pageDuration);
    animation.start();
    return () => animation.stop();
  }, [pageKey, direction, motion, progress, reduce]);
  if (reduce || motion === 'tab' || motion === 'fade') return { opacity: progress, transform: [] };
  if (motion === 'stage') {
    return {
      opacity: progress,
      transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }],
    };
  }
  return { opacity: progress, transform: [{ translateX: progress.interpolate({ inputRange: [0, 1], outputRange: [direction * 12, 0] }) }] };
}

/** Bridge a host stage change without turning it into a full page transition. */
export function useStageReveal(stageKey: string) {
  return usePageEnter(stageKey, 1, 'stage');
}

/** The scrim and sheet share a clock. Retoggling cancels the old exit callback. */
export function useSheetMotion(visible: boolean) {
  const [lastVisible, setLastVisible] = useState(visible);
  const [exiting, setExiting] = useState(false);
  const [progress] = useState(() => new Animated.Value(visible ? 1 : 0));
  const [scrim] = useState(() => new Animated.Value(visible ? 1 : 0));
  const reduce = useReduceMotion();
  if (lastVisible !== visible) {
    setLastVisible(visible);
    setExiting(!visible && motionEnabled && !reduce);
  } else if (reduce && exiting) setExiting(false);
  useLayoutEffect(() => {
    progress.stopAnimation();
    if (!motionEnabled || reduce) { scrim.setValue(visible ? 1 : 0); progress.setValue(visible ? 1 : 0); return; }
    let active = true;
    const backdrop = timing(scrim, visible ? 1 : 0, motionTiming.feedback);
    backdrop.start();
    const animation = visible ? Animated.spring(progress, { toValue: 1, stiffness: 260, damping: 26, mass: 1, overshootClamping: true, useNativeDriver: true }) : timing(progress, 0, motionTiming.sheetOut, accelerate);
    animation.start(({ finished }) => { if (active && finished && !visible) setExiting(false); });
    return () => { active = false; animation.stop(); backdrop.stop(); };
  }, [visible, reduce, progress, scrim]);
  return {
    present: visible || (motionEnabled && !reduce && exiting),
    backdropStyle: { opacity: scrim },
    panelStyle: {
      opacity: progress,
      transform: reduce ? [] : [
        { translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [24, 0] }) },
      ],
    },
  };
}
