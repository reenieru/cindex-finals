export function getNextNumericId(items, fieldName) {
  if (!Array.isArray(items) || items.length === 0) return 1;
  const maxId = items.reduce((highest, item) => {
    const numericId = Number(item?.[fieldName]);
    return Number.isFinite(numericId) ? Math.max(highest, numericId) : highest;
  }, 0);
  return maxId + 1;
}

export function isPositiveInt(val) {
  const num = Number(val);
  return Number.isInteger(num) && num >= 1;
}

export function isValidOptionalInt(val, min, max) {
  if (val === '' || val === null || val === undefined) return true;
  const num = Number(val);
  return Number.isInteger(num) && num >= min && num <= max;
}

export function isValidOptionalNumber(val, min, max) {
  if (val === '' || val === null || val === undefined) return true;
  const num = Number(val);
  return Number.isFinite(num) && num >= min && num <= max;
}

export function isUniqueNumericId(list, fieldName, candidateId, excludeDocId = null) {
  const target = Number(candidateId);
  return !list.some((item) => item.id !== excludeDocId && Number(item[fieldName]) === target);
}

export function existsInCollection(list, fieldName, candidateId) {
  const target = Number(candidateId);
  return list.some((item) => Number(item[fieldName]) === target);
}

export function getMovieGenreIds(movie) {
  if (!movie) return [];
  if (Array.isArray(movie.genreIds) && movie.genreIds.length > 0) {
    return movie.genreIds.map((id) => Number(id)).filter((n) => Number.isFinite(n));
  }
  if (movie.genreId !== null && movie.genreId !== undefined && movie.genreId !== '') {
    const n = Number(movie.genreId);
    return Number.isFinite(n) ? [n] : [];
  }
  return [];
}

export function resolveMovieGenreNames(movie, genreList) {
  const ids = getMovieGenreIds(movie);
  if (ids.length === 0) return 'Unknown Genre';
  const names = ids
    .map((gid) => {
      const found = genreList.find((g) => Number(g.genreId) === gid);
      return found ? found.genreName : null;
    })
    .filter(Boolean);
  return names.length > 0 ? names.join(' · ') : 'Unknown Genre';
}

export function getGenreDependencies(genreId, movies) {
  const numericId = Number(genreId);
  const referencingMovies = movies.filter((m) => getMovieGenreIds(m).includes(numericId));
  if (referencingMovies.length > 0) {
    return {
      blocked: true,
      message: `Cannot delete genre ID ${numericId}: referenced by ${referencingMovies.length} movie(s) (${referencingMovies.map((m) => m.title).join(', ')}). Remove or reassign those movies first.`,
    };
  }
  return { blocked: false, message: '' };
}

export function getDirectorDependencies(directorId, movies) {
  const numericId = Number(directorId);
  const referencingMovies = movies.filter((m) => Number(m.directorId) === numericId);
  if (referencingMovies.length > 0) {
    return {
      blocked: true,
      message: `Cannot delete director ID ${numericId}: referenced by ${referencingMovies.length} movie(s) (${referencingMovies.map((m) => m.title).join(', ')}). Remove or reassign those movies first.`,
    };
  }
  return { blocked: false, message: '' };
}

export function getActorDependencies(actorId, movieActors) {
  const numericId = Number(actorId);
  const referencingCast = movieActors.filter((ma) => Number(ma.actorId) === numericId);
  if (referencingCast.length > 0) {
    return {
      blocked: true,
      message: `Cannot delete actor ID ${numericId}: referenced by ${referencingCast.length} cast record(s) in movieActors. Remove those cast credits first.`,
    };
  }
  return { blocked: false, message: '' };
}

export function getMovieDependencies(movieId, movieActors, reviews) {
  const numericId = Number(movieId);
  const referencingCast = movieActors.filter((ma) => Number(ma.movieId) === numericId);
  const referencingReviews = reviews.filter((r) => Number(r.movieId) === numericId);
  const blockers = [];
  if (referencingCast.length > 0) {
    blockers.push(`${referencingCast.length} cast record(s) in movieActors`);
  }
  if (referencingReviews.length > 0) {
    blockers.push(`${referencingReviews.length} review(s) in reviews`);
  }
  if (blockers.length > 0) {
    return {
      blocked: true,
      message: `Cannot delete movie ID ${numericId}: referenced by ${blockers.join(' and ')}. Remove dependent records first.`,
    };
  }
  return { blocked: false, message: '' };
}
