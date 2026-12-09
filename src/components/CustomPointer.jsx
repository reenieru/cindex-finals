import { useEffect, useState } from 'react';
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from 'framer-motion';

const INTERACTIVE_SELECTOR = [
  'a[href]',
  'button:not(:disabled)',
  '[role="button"]',
  'select:not(:disabled)',
  'summary',
  'label[for]',
  'input[type="checkbox"]:not(:disabled)',
  'input[type="radio"]:not(:disabled)',
  'input[type="submit"]:not(:disabled)',
  '[data-cursor="pointer"]',
  '.cursor-pointer',
].join(',');

const TEXT_SELECTOR = [
  'input[type="text"]',
  'input[type="email"]',
  'input[type="password"]',
  'input[type="search"]',
  'input[type="number"]',
  'input[type="url"]',
  'input[type="tel"]',
  'input:not([type])',
  'textarea',
  '[contenteditable="true"]',
].join(',');

const GRAB_SELECTOR = 'canvas, [data-cursor="grab"], .cursor-grab, .cursor-grabbing';

function detectCursorMode(target) {
  if (!(target instanceof Element)) return 'default';
  if (target.closest('iframe')) return 'hidden';
  if (target.closest(TEXT_SELECTOR)) return 'text';
  if (target.closest(GRAB_SELECTOR)) return 'grab';
  if (target.closest(INTERACTIVE_SELECTOR)) return 'interactive';
  return 'default';
}

export default function CustomPointer() {
  const shouldReduceMotion = useReducedMotion();
  const [enabled, setEnabled] = useState(false);
  const [visible, setVisible] = useState(false);
  const [mode, setMode] = useState('default');
  const [pressed, setPressed] = useState(false);

  const rawX = useMotionValue(-100);
  const rawY = useMotionValue(-100);

  const ringX = useSpring(rawX, {
    stiffness: shouldReduceMotion ? 1000 : 420,
    damping: shouldReduceMotion ? 100 : 32,
    mass: 0.35,
  });
  const ringY = useSpring(rawY, {
    stiffness: shouldReduceMotion ? 1000 : 420,
    damping: shouldReduceMotion ? 100 : 32,
    mass: 0.35,
  });

  useEffect(() => {
    const mediaQuery = window.matchMedia('(hover: hover) and (pointer: fine)');
    const syncAvailability = () => {
      const fine = mediaQuery.matches;
      setEnabled(fine);
      if (!fine) {
        setVisible(false);
        document.documentElement.classList.remove('hud-custom-cursor');
      }
    };

    syncAvailability();
    mediaQuery.addEventListener('change', syncAvailability);
    return () => {
      mediaQuery.removeEventListener('change', syncAvailability);
      document.documentElement.classList.remove('hud-custom-cursor');
    };
  }, []);

  useEffect(() => {
    if (!enabled) return undefined;

    const handlePointerMove = (e) => {
      if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') {
        return;
      }
      rawX.set(e.clientX);
      rawY.set(e.clientY);

      const nextMode = detectCursorMode(e.target);
      if (nextMode === 'hidden') {
        setVisible(false);
        document.documentElement.classList.remove('hud-custom-cursor');
        return;
      }

      setMode(nextMode);
      setVisible(true);
      document.documentElement.classList.add('hud-custom-cursor');
    };

    const handlePointerDown = (e) => {
      if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') {
        return;
      }
      setPressed(true);
    };

    const handlePointerUp = () => {
      setPressed(false);
    };

    const handleLeave = () => {
      setVisible(false);
      setPressed(false);
      document.documentElement.classList.remove('hud-custom-cursor');
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerdown', handlePointerDown, { passive: true });
    window.addEventListener('pointerup', handlePointerUp, { passive: true });
    document.addEventListener('mouseleave', handleLeave);
    window.addEventListener('blur', handleLeave);

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointerup', handlePointerUp);
      document.removeEventListener('mouseleave', handleLeave);
      window.removeEventListener('blur', handleLeave);
      document.documentElement.classList.remove('hud-custom-cursor');
    };
  }, [enabled, rawX, rawY]);

  if (!enabled) return null;

  const isInteractive = mode === 'interactive';
  const isText = mode === 'text';
  const isGrab = mode === 'grab';

  const reticleSize = isInteractive ? 36 : isGrab ? 38 : 24;
  const reticleScale = pressed ? 0.82 : 1;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[9999] overflow-hidden"
    >
      {/* Trailing optical viewfinder reticle */}
      <motion.div
        style={{
          x: ringX,
          y: ringY,
          translateX: '-50%',
          translateY: '-50%',
        }}
        animate={{
          opacity: visible && !isText ? 1 : 0,
          width: reticleSize,
          height: reticleSize,
          scale: reticleScale,
          rotate: isInteractive ? 45 : 0,
        }}
        transition={
          shouldReduceMotion
            ? { duration: 0 }
            : {
                opacity: { duration: 0.14 },
                width: { type: 'spring', stiffness: 460, damping: 32 },
                height: { type: 'spring', stiffness: 460, damping: 32 },
                scale: { type: 'spring', stiffness: 560, damping: 28 },
                rotate: { type: 'spring', stiffness: 360, damping: 28 },
              }
        }
        className="fixed top-0 left-0 drop-shadow-[0_0_2px_rgba(10,10,12,0.85)]"
      >
        {/* Top-left bracket */}
        <span
          className={`absolute top-0 left-0 w-2.5 h-2.5 border-t-[1.75px] border-l-[1.75px] transition-colors duration-150 ${
            isInteractive || pressed ? 'border-[#E10600]' : 'border-white'
          }`}
        />
        {/* Top-right bracket */}
        <span
          className={`absolute top-0 right-0 w-2.5 h-2.5 border-t-[1.75px] border-r-[1.75px] transition-colors duration-150 ${
            isInteractive || isGrab ? 'border-white' : 'border-[#E10600]'
          }`}
        />
        {/* Bottom-left bracket */}
        <span
          className={`absolute bottom-0 left-0 w-2.5 h-2.5 border-b-[1.75px] border-l-[1.75px] transition-colors duration-150 ${
            isInteractive || isGrab ? 'border-white' : 'border-[#E10600]'
          }`}
        />
        {/* Bottom-right bracket */}
        <span
          className={`absolute bottom-0 right-0 w-2.5 h-2.5 border-b-[1.75px] border-r-[1.75px] transition-colors duration-150 ${
            isInteractive || pressed ? 'border-[#E10600]' : 'border-white'
          }`}
        />

        {/* Subtle axis ticks on 3D grab surfaces */}
        {isGrab && (
          <>
            <span className="absolute top-1/2 -left-1.5 -translate-y-1/2 w-1.5 h-[1.5px] bg-[#E10600]" />
            <span className="absolute top-1/2 -right-1.5 -translate-y-1/2 w-1.5 h-[1.5px] bg-[#E10600]" />
          </>
        )}
      </motion.div>

      {/* Instant-tracking center pip / text I-beam */}
      <motion.div
        style={{
          x: rawX,
          y: rawY,
          translateX: '-50%',
          translateY: '-50%',
        }}
        animate={{
          opacity: visible ? 1 : 0,
          scale: pressed ? 0.75 : isInteractive ? 1.25 : 1,
        }}
        transition={{ duration: shouldReduceMotion ? 0 : 0.12 }}
        className="fixed top-0 left-0 flex items-center justify-center"
      >
        {isText ? (
          <div className="relative flex flex-col items-center">
            <span className="w-2.5 h-[1.5px] bg-[#E10600] shadow-[0_0_2px_rgba(10,10,12,0.9)]" />
            <span className="w-[2px] h-4 bg-white shadow-[0_0_3px_rgba(10,10,12,0.95)]" />
            <span className="w-2.5 h-[1.5px] bg-[#E10600] shadow-[0_0_2px_rgba(10,10,12,0.9)]" />
          </div>
        ) : (
          <span
            className={`block rotate-45 transition-all duration-150 ${
              isInteractive
                ? 'w-2 h-2 bg-white border border-[#E10600] shadow-[0_0_10px_rgba(225,6,0,0.85),0_0_2px_rgba(10,10,12,0.95)]'
                : 'w-1.5 h-1.5 bg-[#E10600] ring-1 ring-white/90 shadow-[0_0_8px_rgba(225,6,0,0.75),0_0_2px_rgba(10,10,12,0.9)]'
            }`}
          />
        )}
      </motion.div>
    </div>
  );
}
