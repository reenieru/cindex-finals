import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Lock } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  HudCornerBracketsSweep,
  TelemetryProgressBar,
} from '../components/HudMotionPrimitives';
import Movies from '../components/admin/Movies';
import Genres from '../components/admin/Genres';
import Directors from '../components/admin/Directors';
import Actors from '../components/admin/Actors';
import MovieActors from '../components/admin/MovieActors';
import Reviews from '../components/admin/Reviews';

const TABS = [
  { id: 'movies', label: 'Movies' },
  { id: 'genres', label: 'Genres' },
  { id: 'directors', label: 'Directors' },
  { id: 'actors', label: 'Actors' },
  { id: 'movieActors', label: 'Movie Actors' },
  { id: 'reviews', label: 'Reviews' },
];

export default function ManagePage({ user, authReady, onOpenLogin }) {
  const [activeTab, setActiveTab] = useState('movies');
  const shouldReduceMotion = useReducedMotion();

  if (!authReady) {
    return (
      <main className="min-h-[calc(100vh-59px)] bg-[#F7F8FA] hud-grid-light flex items-center justify-center px-4">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-[#0A0A0C]/20 border-t-[#E10600] rounded-full animate-spin mx-auto mb-3" />
          <p className="font-display text-xs tracking-[0.18em] uppercase text-[#555963]">
            Checking Account
          </p>
        </div>
      </main>
    );
  }

  if (!user) {
    return (
      <main className="relative min-h-[calc(100vh-59px)] bg-[#0A0A0C] hud-grid-dark flex items-center justify-center px-4 py-16 overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex items-center justify-center"
        >
          <div className="w-[520px] h-[520px] rounded-full bg-[radial-gradient(circle,rgba(225,6,0,0.16)_0%,rgba(255,255,255,0.06)_44%,transparent_72%)] blur-2xl" />
        </div>

        <motion.div
          initial={
            shouldReduceMotion
              ? { opacity: 0 }
              : { opacity: 0, y: 18, scale: 0.96, filter: 'blur(4px)' }
          }
          animate={
            shouldReduceMotion
              ? { opacity: 1 }
              : { opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }
          }
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          className="relative max-w-md w-full"
        >
          <div className="hud-holo-frame hud-chamfer">
            <div className="hud-holo-surface hud-chamfer p-8 text-center overflow-hidden">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 hud-holo-lattice opacity-85"
              />
              {!shouldReduceMotion && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-24 hud-holo-sweep-beam"
                />
              )}
              <div className="relative z-10 hud-holo-prism-bar h-1.5 -mx-8 -mt-8 mb-6 border-b border-white/20" />
              <TelemetryProgressBar active durationMs={520} />
              {!shouldReduceMotion && (
                <HudCornerBracketsSweep active insetClass="inset-2.5" />
              )}

              <div className="relative z-10">
                <div className="w-11 h-11 mx-auto mb-4 bg-white/[0.06] border border-[#E10600]/55 flex items-center justify-center hud-chamfer-sm shadow-[0_0_20px_rgba(225,6,0,0.28)]">
                  <Lock size={18} className="text-[#E10600]" />
                </div>
                <p className="font-display text-[11px] tracking-[0.22em] uppercase text-[#E10600] mb-2">
                  Account Required
                </p>
                <h1 className="font-title text-2xl text-white tracking-[0.04em] mb-3">
                  Sign In to Manage
                </h1>
                <p className="text-sm text-[#B8B8BE] leading-relaxed mb-6">
                  Anyone with an account can create, update, and delete movies, genres, actors, directors, cast credits, and reviews.
                </p>
                <div className="flex flex-col sm:flex-row gap-3 justify-center">
                  <button
                    type="button"
                    onClick={onOpenLogin}
                    className="px-6 py-2.5 bg-[#E10600] hover:bg-[#B80500] text-white text-xs font-display tracking-[0.15em] uppercase transition-colors cursor-pointer hud-chamfer-sm shadow-[0_0_24px_-6px_rgba(225,6,0,0.75)]"
                  >
                    Sign In / Create Account
                  </button>
                  <Link
                    to="/"
                    className="px-5 py-2.5 border border-white/25 bg-white/[0.05] text-white hover:border-[#E10600] hover:text-[#E10600] text-xs font-display tracking-[0.15em] uppercase transition-colors hud-chamfer-sm"
                  >
                    Back to Catalog
                  </Link>
                </div>
              </div>
            </div>
          </div>

          <div
            aria-hidden="true"
            className="pointer-events-none mx-auto mt-3 h-[2px] w-3/4 bg-gradient-to-r from-transparent via-[#E10600]/80 to-transparent shadow-[0_0_16px_rgba(225,6,0,0.65)]"
          />
        </motion.div>
      </main>
    );
  }

  return (
    <main className="min-h-[calc(100vh-59px)] bg-[#F7F8FA] hud-grid-light py-10 sm:py-14 px-4 sm:px-8">
      <div className="max-w-[1440px] mx-auto">
        <div className="relative flex flex-col sm:flex-row sm:items-end justify-between gap-6 pb-8 mb-8 border-b border-[#0A0A0C]/15">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          >
            <p className="font-display text-xs tracking-[0.24em] uppercase text-[#E10600] mb-2">
              Catalog Workspace
            </p>
            <h1 className="font-title text-3xl sm:text-4xl text-[#0A0A0C] tracking-[0.04em]">
              Manage Catalog
            </h1>
          </motion.div>

          <Link
            to="/"
            className="inline-flex items-center gap-2 px-5 py-2.5 border border-[#0A0A0C]/25 bg-white hover:border-[#E10600] hover:text-[#E10600] text-xs font-display tracking-[0.15em] uppercase text-[#0A0A0C] transition-colors hud-chamfer-sm shadow-xs self-start sm:self-auto"
          >
            <ArrowLeft size={14} />
            <span>Back to Catalog</span>
          </Link>

          <motion.div
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            className="absolute bottom-0 left-0 w-32 h-[2px] bg-[#E10600] origin-left"
          />
        </div>

        {/* Collection Tabs with sliding indicator */}
        <div
          className="flex flex-wrap items-center gap-2 mb-8 pb-4 border-b border-[#0A0A0C]/10"
          role="tablist"
          aria-label="Firestore collections"
        >
          {TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <motion.button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                whileTap={{ scale: 0.97 }}
                onClick={() => setActiveTab(tab.id)}
                className={`relative px-4 py-2 text-xs font-display tracking-[0.14em] uppercase whitespace-nowrap shrink-0 transition-colors cursor-pointer hud-chamfer-sm ${
                  isActive
                    ? 'text-white'
                    : 'bg-white text-[#555963] border border-[#0A0A0C]/15 hover:text-[#0A0A0C] hover:border-[#0A0A0C]/35'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="manage-active-tab"
                    transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                    className="absolute inset-0 bg-[#0A0A0C] border-b-2 border-[#E10600] hud-chamfer-sm"
                  />
                )}
                <span className="relative z-10">{tab.label}</span>
              </motion.button>
            );
          })}
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          >
            {activeTab === 'movies' && <Movies />}
            {activeTab === 'genres' && <Genres />}
            {activeTab === 'directors' && <Directors />}
            {activeTab === 'actors' && <Actors />}
            {activeTab === 'movieActors' && <MovieActors />}
            {activeTab === 'reviews' && <Reviews />}
          </motion.div>
        </AnimatePresence>
      </div>
    </main>
  );
}
