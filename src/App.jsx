import { useEffect, useState } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from './config/firebase';
import { ErrorBoundary } from './components/ErrorBoundary';
import Navbar from './components/Navbar';
import LoginModal from './components/LoginModal';
import CustomPointer from './components/CustomPointer';
import HomePage from './pages/HomePage';
import GenresPage from './pages/GenresPage';
import ActorsPage from './pages/ActorsPage';
import DirectorsPage from './pages/DirectorsPage';
import ManagePage from './pages/ManagePage';

function AnimatedRoutes({ user, authReady, onOpenLogin }) {
  const location = useLocation();

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={location.pathname}
        initial={{ opacity: 0, y: 12, scale: 0.992 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -8, scale: 0.996 }}
        transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
        className="flex-1 will-change-transform"
      >
        <Routes location={location}>
          <Route path="/" element={<HomePage />} />
          <Route path="/genres" element={<GenresPage />} />
          <Route path="/actors" element={<ActorsPage />} />
          <Route path="/directors" element={<DirectorsPage />} />
          <Route
            path="/manage"
            element={
              <ManagePage
                user={user}
                authReady={authReady}
                onOpenLogin={onOpenLogin}
              />
            }
          />
        </Routes>
      </motion.div>
    </AnimatePresence>
  );
}

export default function App() {
  const [loginOpen, setLoginOpen] = useState(false);
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <BrowserRouter basename={import.meta.env.BASE_URL}>
          <div className="min-h-screen bg-white text-[#0A0A0C] flex flex-col">
            <CustomPointer />
            <Navbar user={user} onOpenLogin={() => setLoginOpen(true)} />
            <AnimatedRoutes
              user={user}
              authReady={authReady}
              onOpenLogin={() => setLoginOpen(true)}
            />
            <LoginModal
              open={loginOpen}
              onClose={() => setLoginOpen(false)}
              user={user}
            />
          </div>
        </BrowserRouter>
      </MotionConfig>
    </ErrorBoundary>
  );
}
