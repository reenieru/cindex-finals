import { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import {
  getMovies,
  getGenres,
  getDirectors,
  getActors,
  getMovieActors,
  getReviews,
} from '../utils/api';
import HeroSection from '../components/HeroSection';
import ArchiveSection from '../components/ArchiveSection';
import { VelocityMarquee } from '../components/HudMotionPrimitives';

export default function HomePage() {
  const [searchParams] = useSearchParams();
  const genreParam = searchParams.get('genre');
  const initialGenreId = genreParam ? Number(genreParam) : null;

  const [movies, setMovies] = useState([]);
  const [genres, setGenres] = useState([]);
  const [directors, setDirectors] = useState([]);
  const [actors, setActors] = useState([]);
  const [movieActors, setMovieActors] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function loadCatalog() {
      try {
        const [
          moviesData,
          genresData,
          directorsData,
          actorsData,
          movieActorsData,
          reviewsData,
        ] = await Promise.all([
          getMovies(),
          getGenres(),
          getDirectors(),
          getActors(),
          getMovieActors(),
          getReviews(),
        ]);

        if (!active) return;

        setMovies(Array.isArray(moviesData) ? moviesData : []);
        setGenres(Array.isArray(genresData) ? genresData : []);
        setDirectors(Array.isArray(directorsData) ? directorsData : []);
        setActors(Array.isArray(actorsData) ? actorsData : []);
        setMovieActors(Array.isArray(movieActorsData) ? movieActorsData : []);
        setReviews(Array.isArray(reviewsData) ? reviewsData : []);
        setError('');
      } catch (err) {
        if (active) setError(err.message || 'Failed to load catalog.');
      } finally {
        if (active) setLoading(false);
      }
    }

    loadCatalog();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!loading && genreParam) {
      const el = document.getElementById('archive');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }
  }, [loading, genreParam]);

  return (
    <main>
      {error && (
        <div className="bg-[#E10600]/10 border-b border-[#E10600]/30 px-4 sm:px-8 py-3 text-xs text-[#E10600] text-center">
          {error}
        </div>
      )}
      <HeroSection
        movies={movies}
        genres={genres}
        directors={directors}
        loading={loading}
      />
      <VelocityMarquee items={movies.map((m) => m.title)} />
      <ArchiveSection
        movies={movies}
        genres={genres}
        directors={directors}
        actors={actors}
        movieActors={movieActors}
        reviews={reviews}
        initialGenreId={Number.isFinite(initialGenreId) ? initialGenreId : null}
      />
      <footer className="bg-[#0D0E12] text-white/60 border-t border-white/10 py-8 px-4 sm:px-8">
        <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
          <span className="font-nav tracking-[0.22em] uppercase text-white/85">
            CINDEX
          </span>
          <div className="flex items-center gap-6">
            <Link to="/genres" className="hover:text-white transition-colors">
              Genres
            </Link>
            <Link to="/actors" className="hover:text-white transition-colors">
              Actors
            </Link>
            <Link to="/directors" className="hover:text-white transition-colors">
              Directors
            </Link>
            <Link to="/manage" className="text-[#E10600] hover:text-white transition-colors font-medium">
              Catalog Manager
            </Link>
          </div>
        </div>
      </footer>
    </main>
  );
}
