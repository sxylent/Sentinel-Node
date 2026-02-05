/**
 * Sentinel Node - Scroll Animations Hook
 * Provides scroll progress tracking and transform values for animations
 */

import { useScroll, useTransform, MotionValue } from 'framer-motion';
import { useRef } from 'react';
import type { RefObject } from 'react';

interface ScrollAnimationValues {
  scrollYProgress: MotionValue<number>;
  scrollY: MotionValue<number>;
  hexagonScale: MotionValue<number>;
  hexagonY: MotionValue<number>;
  hexagonOpacity: MotionValue<number>;
  backgroundSpeed: MotionValue<number>;
  analyticsOpacity: MotionValue<number>;
  analyticsY: MotionValue<number>;
}

export function useScrollAnimations(): ScrollAnimationValues & { containerRef: RefObject<HTMLDivElement | null> } {
  const containerRef = useRef<HTMLDivElement | null>(null);

  const { scrollYProgress, scrollY } = useScroll({
    container: containerRef,
  });

  // Hexagon transforms - shrinks and moves up as user scrolls
  const hexagonScale = useTransform(scrollYProgress, [0, 0.5], [1, 0.6]);
  const hexagonY = useTransform(scrollYProgress, [0, 0.5], [0, -100]);
  const hexagonOpacity = useTransform(scrollYProgress, [0, 0.4], [1, 0]);

  // Background animation speed control
  const backgroundSpeed = useTransform(scrollYProgress, [0, 0.5], [1, 0.3]);

  // Analytics section fades in and slides up
  const analyticsOpacity = useTransform(scrollYProgress, [0.3, 0.6], [0, 1]);
  const analyticsY = useTransform(scrollYProgress, [0.3, 0.6], [100, 0]);

  return {
    containerRef,
    scrollYProgress,
    scrollY,
    hexagonScale,
    hexagonY,
    hexagonOpacity,
    backgroundSpeed,
    analyticsOpacity,
    analyticsY,
  };
}

export default useScrollAnimations;
