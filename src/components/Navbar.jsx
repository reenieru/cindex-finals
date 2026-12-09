import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
} from 'framer-motion';

export default function Navbar({ onOpenLogin, user }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const shouldReduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const progressScaleX = useSpring(scrollYProgress, {
    stiffness: 240,
    damping: 32,
    mass: 0.25,
  });

  const navItems = [
    { to: '/', label: 'Home' },
    { to: '/genres', label: 'Genres' },
    { to: '/actors', label: 'Actors' },
    { to: '/directors', label: 'Directors' },
    ...(user ? [{ to: '/manage', label: 'Manage' }] : []),
  ];

  const linkClass = ({ isActive }) =>
    `relative py-1 text-xs font-nav tracking-[0.14em] uppercase whitespace-nowrap shrink-0 transition-colors duration-150 ${
      isActive ? 'text-[#E10600]' : 'text-[#0A0A0C]/75 hover:text-[#0A0A0C]'
    }`;

  return (
    <header className="sticky top-0 z-40 w-full bg-[linear-gradient(115deg,rgba(255,255,255,0.98)_0%,rgba(245,247,251,0.98)_52%,rgba(234,238,246,0.98)_84%,rgba(225,6,0,0.055)_100%)] border-b border-[#0A0A0C]/12 shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_10px_28px_-18px_rgba(10,10,12,0.22)]">
      <div className="hud-metallic-bar h-[3px] w-full border-b border-[#0A0A0C]/10" />
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 h-14 flex items-center justify-between gap-8">
        {/* Zone 1: Brand Logo */}
        <Link
          to="/"
          className="group relative flex items-center shrink-0 py-1 focus-visible:outline-2 focus-visible:outline-[#E10600]"
          aria-label="CINDEX home"
        >
          <span className="font-nav text-lg sm:text-xl tracking-[0.22em] group-hover:tracking-[0.27em] text-[#0A0A0C] transition-[letter-spacing,color] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)]">
            CINDEX
          </span>
          <span
            aria-hidden="true"
            className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#E10600] scale-x-0 group-hover:scale-x-100 origin-left transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)]"
          />
        </Link>

        {/* Zone 2: Center Navigation Links */}
        <nav className="hidden md:flex items-center gap-8" aria-label="Primary navigation">
          {navItems.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.to === '/'} className={linkClass}>
              {({ isActive }) => (
                <>
                  <span>{item.label}</span>
                  {isActive && (
                    <motion.span
                      layoutId="cindex-nav-indicator"
                      className="absolute left-0 right-0 -bottom-[2px] h-[2px] bg-[#E10600]"
                      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                    />
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Zone 3: Login / Account Button + Mobile Toggle */}
        <div className="flex items-center gap-3 shrink-0">
          <motion.button
            type="button"
            onClick={onOpenLogin}
            whileHover={shouldReduceMotion ? undefined : { y: -1 }}
            whileTap={shouldReduceMotion ? undefined : { scale: 0.96 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="group relative overflow-hidden px-5 py-2 bg-[#0A0A0C] text-white hover:bg-[#E10600] text-xs font-nav tracking-[0.16em] uppercase whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer hud-chamfer-sm focus-visible:outline-2 focus-visible:outline-[#E10600] max-w-[180px] truncate"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 -translate-x-full group-hover:translate-x-[140%] transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] bg-[linear-gradient(115deg,transparent_25%,rgba(255,255,255,0.28)_50%,transparent_75%)] skew-x-[-18deg]"
            />
            <span className="relative z-10">{user ? 'Account' : 'Login'}</span>
          </motion.button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden p-2 text-[#0A0A0C] hover:text-[#E10600] transition-colors cursor-pointer"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {/* Scroll-linked crimson progress rail along bottom edge */}
      {!shouldReduceMotion && (
        <motion.div
          aria-hidden="true"
          style={{ scaleX: progressScaleX }}
          className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#E10600] origin-left pointer-events-none"
        />
      )}

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.nav
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.16 }}
            aria-label="Mobile navigation"
            className="md:hidden border-t border-[#0A0A0C]/12 bg-gradient-to-b from-white via-[#F6F8FC] to-[#EEF2F7] px-6 py-4 flex flex-col gap-3"
          >
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `py-2 text-sm font-nav tracking-[0.14em] uppercase border-b border-[#0A0A0C]/8 ${
                    isActive ? 'text-[#E10600]' : 'text-[#0A0A0C]'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
