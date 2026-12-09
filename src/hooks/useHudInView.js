import { useRef } from 'react';
import { useInView, useReducedMotion } from 'framer-motion';

/**
 * Framer Motion viewport observer hook that triggers a smooth HUD
 * reveal animation when the observed element enters the viewport.
 */
export function useHudInView({
  once = true,
  amount = 0.12,
  margin = '0px 0px -36px 0px',
  delay = 0,
  duration = 0.42,
} = {}) {
  const ref = useRef(null);
  const isInView = useInView(ref, { once, amount, margin });
  const shouldReduceMotion = useReducedMotion();

  const initial = shouldReduceMotion
    ? { opacity: 0 }
    : {
        opacity: 0,
        y: 18,
        scale: 0.985,
      };

  const animate = isInView
    ? { opacity: 1, y: 0, scale: 1 }
    : initial;

  const transition = shouldReduceMotion
    ? { duration: 0.2, delay }
    : {
        duration,
        delay,
        ease: [0.16, 1, 0.3, 1],
      };

  return {
    ref,
    isInView,
    shouldReduceMotion,
    motionProps: {
      ref,
      initial,
      animate,
      transition,
    },
  };
}
