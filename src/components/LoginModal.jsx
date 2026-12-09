import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'framer-motion';
import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import { ArrowRight, Eye, EyeOff, LogOut, X } from 'lucide-react';
import { auth } from '../config/firebase';
import {
  HudCornerBracketsSweep,
  TelemetryProgressBar,
} from './HudMotionPrimitives';

function formatAuthError(err) {
  const code = err?.code || '';
  if (
    code === 'auth/invalid-credential' ||
    code === 'auth/wrong-password' ||
    code === 'auth/user-not-found'
  ) {
    return 'Invalid email or password.';
  }
  if (code === 'auth/email-already-in-use') {
    return 'An account with this email already exists.';
  }
  if (code === 'auth/weak-password') {
    return 'Password must be at least 6 characters.';
  }
  if (code === 'auth/operation-not-allowed') {
    return 'This sign-in provider is not enabled yet in Firebase Console -> Authentication -> Sign-in method.';
  }
  if (code === 'auth/popup-closed-by-user') {
    return 'Sign-in popup was closed before completing.';
  }
  return err?.message || 'Authentication failed. Please try again.';
}

export default function LoginModal({ open, onClose, user }) {
  const [mode, setMode] = useState('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [pointerActive, setPointerActive] = useState(false);
  const panelRef = useRef(null);
  const navigate = useNavigate();
  const shouldReduceMotion = useReducedMotion();

  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const smoothX = useSpring(pointerX, { stiffness: 210, damping: 26, mass: 0.4 });
  const smoothY = useSpring(pointerY, { stiffness: 210, damping: 26, mass: 0.4 });

  const glareX = useTransform(smoothX, [-1, 1], [-120, 120]);
  const glareY = useTransform(smoothY, [-1, 1], [-110, 110]);
  const latticeX = useTransform(smoothX, [-1, 1], [-5, 5]);
  const latticeY = useTransform(smoothY, [-1, 1], [-4, 4]);

  useEffect(() => {
    if (!open) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  const handlePointerMove = (e) => {
    if (shouldReduceMotion || !panelRef.current) return;
    const rect = panelRef.current.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    pointerX.set(Math.max(-1, Math.min(1, nx)));
    pointerY.set(Math.max(-1, Math.min(1, ny)));
  };

  const handlePointerLeave = () => {
    setPointerActive(false);
    pointerX.set(0);
    pointerY.set(0);
  };

  const handleEmailAuth = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Email and password are required.');
      return;
    }

    setBusy(true);
    try {
      if (mode === 'signup') {
        await createUserWithEmailAndPassword(auth, email.trim(), password);
      } else {
        await signInWithEmailAndPassword(auth, email.trim(), password);
      }
      setEmail('');
      setPassword('');
      onClose();
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError('');
    setBusy(true);
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
      onClose();
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleSignOut = async () => {
    setError('');
    setBusy(true);
    try {
      await signOut(auth);
      onClose();
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleOpenManage = () => {
    setError('');
    onClose();
    navigate('/manage');
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 bg-[#0A0A0C]/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="login-modal-title"
          onClick={onClose}
        >
          {/* Ambient holographic projection aura */}
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 flex items-center justify-center overflow-hidden"
          >
            <div className="w-[540px] h-[540px] rounded-full bg-[radial-gradient(circle,rgba(225,6,0,0.16)_0%,rgba(255,255,255,0.06)_42%,transparent_72%)] blur-2xl" />
          </div>

          <motion.div
            initial={
              shouldReduceMotion
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.94, y: 18, filter: 'blur(6px)' }
            }
            animate={
              shouldReduceMotion
                ? { opacity: 1 }
                : { opacity: 1, scale: 1, y: 0, filter: 'blur(0px)' }
            }
            exit={
              shouldReduceMotion
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.96, y: 12, filter: 'blur(4px)' }
            }
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md my-auto"
          >
            {/* Outer prismatic chamfered frame */}
            <div
              ref={panelRef}
              onPointerEnter={() => setPointerActive(true)}
              onPointerMove={handlePointerMove}
              onPointerLeave={handlePointerLeave}
              className="hud-holo-frame hud-chamfer"
            >
              <div className="hud-holo-surface hud-chamfer p-7 overflow-hidden">
                {/* Optical interference scanlines & grid with subtle pointer parallax */}
                <motion.div
                  aria-hidden="true"
                  style={shouldReduceMotion ? undefined : { x: latticeX, y: latticeY }}
                  className="pointer-events-none absolute -inset-3 hud-holo-lattice opacity-90 z-0"
                />

                {/* Traveling optical laser refresh sweep */}
                {!shouldReduceMotion && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 h-28 hud-holo-sweep-beam z-10"
                  />
                )}

                {/* Pointer-reactive holographic specular glare */}
                {!shouldReduceMotion && (
                  <motion.div
                    aria-hidden="true"
                    style={{ x: glareX, y: glareY }}
                    animate={{ opacity: pointerActive ? 0.85 : 0.38 }}
                    transition={{ duration: 0.25 }}
                    className="pointer-events-none absolute left-1/2 top-1/2 -ml-44 -mt-44 w-88 h-88 rounded-full bg-[radial-gradient(circle,rgba(255,255,255,0.18)_0%,rgba(225,6,0,0.12)_40%,transparent_74%)] blur-xl z-10"
                  />
                )}

                {/* Top optical prism edge + telemetry progress lock */}
                <div className="relative z-20 hud-holo-prism-bar h-1.5 -mx-7 -mt-7 mb-6 border-b border-white/20" />
                <TelemetryProgressBar active durationMs={520} />
                {!shouldReduceMotion && (
                  <HudCornerBracketsSweep active insetClass="inset-2.5" />
                )}

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close account modal"
                  className="absolute top-5 right-5 z-30 p-2 text-white/65 hover:text-[#E10600] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E10600]"
                >
                  <X size={18} />
                </button>

                <div className="relative z-20">
                  {user ? (
                    <div>
                      <p className="font-display text-[11px] tracking-[0.22em] text-[#E10600] uppercase mb-1">
                        Account Active
                      </p>
                      <h2
                        id="login-modal-title"
                        className="font-title text-2xl text-white tracking-[0.04em] mb-2"
                      >
                        Signed In
                      </h2>
                      <p className="text-sm text-[#B8B8BE] mb-6 leading-relaxed">
                        Signed in as{' '}
                        <span className="font-medium text-white break-all">
                          {user.email || user.displayName || user.uid}
                        </span>
                        . You can create, update, and delete catalog entries.
                      </p>

                      {error && (
                        <p className="text-xs text-[#FF8B88] bg-[#E10600]/18 border border-[#E10600]/45 px-3 py-2 mb-4">
                          {error}
                        </p>
                      )}

                      <div className="flex flex-col sm:flex-row gap-3">
                        <button
                          type="button"
                          onClick={handleOpenManage}
                          className="group relative overflow-hidden flex-1 inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#E10600] hover:bg-[#B80500] text-white text-xs font-display tracking-[0.15em] uppercase transition-colors cursor-pointer hud-chamfer-sm shadow-[0_0_24px_-6px_rgba(225,6,0,0.75)]"
                        >
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 -translate-x-full group-hover:translate-x-[140%] transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] bg-[linear-gradient(115deg,transparent_25%,rgba(255,255,255,0.3)_50%,transparent_75%)] skew-x-[-18deg]"
                          />
                          <span className="relative z-10">Catalog Manager</span>
                          <ArrowRight size={14} className="relative z-10" />
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={handleSignOut}
                          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 border border-white/25 bg-white/[0.05] text-white hover:border-[#E10600] hover:text-[#E10600] hover:bg-[#E10600]/[0.08] text-xs font-display tracking-[0.14em] uppercase transition-colors cursor-pointer hud-chamfer-sm"
                        >
                          <LogOut size={14} />
                          <span>Sign Out</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div>
                      <p className="font-display text-[11px] tracking-[0.22em] text-[#E10600] uppercase mb-1">
                        Account Access
                      </p>
                      <h2
                        id="login-modal-title"
                        className="font-title text-2xl text-white tracking-[0.04em] mb-2"
                      >
                        {mode === 'signin' ? 'Sign In' : 'Create Account'}
                      </h2>
                      <p className="text-sm text-[#B8B8BE] mb-5 leading-relaxed">
                        Any signed-in account can create, update, and delete catalog records.
                      </p>

                      {/* Mode switcher with optical glass indicator */}
                      <div className="grid grid-cols-2 gap-1.5 p-1 bg-white/[0.04] border border-white/15 mb-5">
                        <button
                          type="button"
                          onClick={() => {
                            setMode('signin');
                            setError('');
                          }}
                          className={`relative py-2 text-xs font-display tracking-[0.14em] uppercase transition-colors cursor-pointer ${
                            mode === 'signin'
                              ? 'text-[#0A0A0C]'
                              : 'text-[#B8B8BE] hover:text-white'
                          }`}
                        >
                          {mode === 'signin' && (
                            <motion.span
                              layoutId="holo-login-mode"
                              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                              className="absolute inset-0 bg-[linear-gradient(120deg,#FFFFFF_0%,#EDEDEF_55%,#FFFFFF_100%)] shadow-[0_0_16px_rgba(255,255,255,0.35)]"
                            />
                          )}
                          <span className="relative z-10">Sign In</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setMode('signup');
                            setError('');
                          }}
                          className={`relative py-2 text-xs font-display tracking-[0.14em] uppercase transition-colors cursor-pointer ${
                            mode === 'signup'
                              ? 'text-[#0A0A0C]'
                              : 'text-[#B8B8BE] hover:text-white'
                          }`}
                        >
                          {mode === 'signup' && (
                            <motion.span
                              layoutId="holo-login-mode"
                              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                              className="absolute inset-0 bg-[linear-gradient(120deg,#FFFFFF_0%,#EDEDEF_55%,#FFFFFF_100%)] shadow-[0_0_16px_rgba(255,255,255,0.35)]"
                            />
                          )}
                          <span className="relative z-10">Create Account</span>
                        </button>
                      </div>

                      <form onSubmit={handleEmailAuth} className="space-y-4">
                        <div>
                          <label
                            htmlFor="login-email"
                            className="block font-display text-[11px] tracking-[0.14em] uppercase text-[#E6E6EA] mb-1.5"
                          >
                            Email
                          </label>
                          <input
                            id="login-email"
                            type="email"
                            autoComplete="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="name@example.com"
                            className="w-full px-3.5 py-2.5 bg-[#0A0A0C]/80 border border-white/18 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-[#E10600] focus:shadow-[0_0_18px_rgba(225,6,0,0.24)] transition-all"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="login-password"
                            className="block font-display text-[11px] tracking-[0.14em] uppercase text-[#E6E6EA] mb-1.5"
                          >
                            Password
                          </label>
                          <div className="relative">
                            <input
                              id="login-password"
                              type={showPassword ? 'text' : 'password'}
                              autoComplete={
                                mode === 'signin' ? 'current-password' : 'new-password'
                              }
                              value={password}
                              onChange={(e) => setPassword(e.target.value)}
                              placeholder="••••••••"
                              className="w-full pl-3.5 pr-10 py-2.5 bg-[#0A0A0C]/80 border border-white/18 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-[#E10600] focus:shadow-[0_0_18px_rgba(225,6,0,0.24)] transition-all"
                            />
                            <button
                              type="button"
                              onClick={() => setShowPassword((prev) => !prev)}
                              aria-label={showPassword ? 'Hide password' : 'Show password'}
                              className="absolute inset-y-0 right-0 px-3 text-white/55 hover:text-[#E10600] transition-colors cursor-pointer"
                            >
                              {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                            </button>
                          </div>
                        </div>

                        {error && (
                          <p className="text-xs text-[#FF8B88] bg-[#E10600]/18 border border-[#E10600]/45 px-3 py-2">
                            {error}
                          </p>
                        )}

                        <button
                          type="submit"
                          disabled={busy}
                          className="group relative overflow-hidden w-full px-5 py-2.5 bg-[#E10600] hover:bg-[#B80500] text-white text-xs font-display tracking-[0.15em] uppercase transition-colors cursor-pointer hud-chamfer-sm disabled:opacity-50 shadow-[0_0_24px_-6px_rgba(225,6,0,0.75)]"
                        >
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 -translate-x-full group-hover:translate-x-[140%] transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] bg-[linear-gradient(115deg,transparent_25%,rgba(255,255,255,0.3)_50%,transparent_75%)] skew-x-[-18deg]"
                          />
                          <span className="relative z-10">
                            {busy
                              ? 'Please wait...'
                              : mode === 'signin'
                                ? 'Sign In'
                                : 'Create Account'}
                          </span>
                        </button>
                      </form>

                      <div className="my-4 flex items-center gap-3">
                        <div className="h-px flex-1 bg-gradient-to-r from-transparent via-white/25 to-white/10" />
                        <span className="text-[11px] font-display uppercase tracking-[0.14em] text-[#9A9AA2]">
                          Or
                        </span>
                        <div className="h-px flex-1 bg-gradient-to-l from-transparent via-white/25 to-white/10" />
                      </div>

                      <button
                        type="button"
                        disabled={busy}
                        onClick={handleGoogleSignIn}
                        className="group relative overflow-hidden w-full px-5 py-2.5 border border-white/25 bg-white/[0.06] hover:border-[#E10600] hover:bg-[#E10600]/[0.09] hover:text-white text-white text-xs font-display tracking-[0.14em] uppercase transition-colors cursor-pointer hud-chamfer-sm disabled:opacity-50"
                      >
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 -translate-x-full group-hover:translate-x-[140%] transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] bg-[linear-gradient(115deg,transparent_25%,rgba(255,255,255,0.22)_50%,transparent_75%)] skew-x-[-18deg]"
                        />
                        <span className="relative z-10">Continue with Google</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Subtle holographic projector emitter line underneath */}
            <div
              aria-hidden="true"
              className="pointer-events-none mx-auto mt-3 h-[2px] w-3/4 bg-gradient-to-r from-transparent via-[#E10600]/80 to-transparent shadow-[0_0_16px_rgba(225,6,0,0.65)]"
            />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

