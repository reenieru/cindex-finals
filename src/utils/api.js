import { auth, db } from '../config/firebase';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  setDoc,
} from 'firebase/firestore';

async function request(path, options = {}) {
  const method = (options.method || 'GET').toUpperCase();
  const segments = path.split('/').filter(Boolean);
  const collectionName = segments[0];
  const documentId = segments[1] ? decodeURIComponent(segments[1]) : null;

  if (!collectionName) {
    throw new Error('A Firestore collection name is required');
  }

  const data = options.body ? JSON.parse(options.body) : null;

  if (method === 'GET') {
    if (documentId) {
      const snapshot = await getDoc(doc(db, collectionName, documentId));
      if (!snapshot.exists()) {
        throw new Error(`${collectionName} record not found`);
      }
      return { id: snapshot.id, ...snapshot.data() };
    }

    const snapshot = await getDocs(collection(db, collectionName));
    return snapshot.docs.map((item) => ({ id: item.id, ...item.data() }));
  }

  if (method === 'POST') {
    if (!data) throw new Error('Record data is required');
    const record = {
      ...data,
      userId: auth.currentUser?.uid || null,
    };
    const documentReference = await addDoc(collection(db, collectionName), record);
    return { id: documentReference.id, ...record };
  }

  if (!documentId) {
    throw new Error('A Firestore document ID is required');
  }

  const documentReference = doc(db, collectionName, documentId);

  if (method === 'PUT') {
    if (!data) throw new Error('Record update data is required');

    const snapshot = await getDoc(documentReference);
    if (!snapshot.exists()) throw new Error(`${collectionName} record not found`);

    const existing = snapshot.data();
    if (existing.userId && auth.currentUser?.uid && existing.userId !== auth.currentUser.uid) {
      throw new Error('Forbidden: only the record owner can update this record');
    }

    await setDoc(documentReference, data, { merge: true });
    return { id: snapshot.id, ...existing, ...data };
  }

  if (method === 'DELETE') {
    const snapshot = await getDoc(documentReference);
    if (!snapshot.exists()) throw new Error(`${collectionName} record not found`);

    const existing = snapshot.data();
    if (existing.userId && auth.currentUser?.uid && existing.userId !== auth.currentUser.uid) {
      throw new Error('Forbidden: only the record owner can delete this record');
    }

    await deleteDoc(documentReference);
    return { id: snapshot.id, ...existing };
  }

  throw new Error(`Unsupported request method: ${method}`);
}

// Movies
export function getMovies() {
  return request('/movies');
}

export function getMovieById(id) {
  return request(`/movies/${encodeURIComponent(id)}`);
}

export function createMovie(data) {
  return request('/movies', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export function updateMovie(id, data) {
  return request(`/movies/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export function deleteMovie(id) {
  return request(`/movies/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

// Genres
export function getGenres() {
  return request('/genres');
}

export function getGenreById(id) {
  return request(`/genres/${encodeURIComponent(id)}`);
}

export function createGenre(data) {
  return request('/genres', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export function updateGenre(id, data) {
  return request(`/genres/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export function deleteGenre(id) {
  return request(`/genres/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

// Directors
export function getDirectors() {
  return request('/directors');
}

export function getDirectorById(id) {
  return request(`/directors/${encodeURIComponent(id)}`);
}

export function createDirector(data) {
  return request('/directors', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export function updateDirector(id, data) {
  return request(`/directors/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export function deleteDirector(id) {
  return request(`/directors/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

// Actors
export function getActors() {
  return request('/actors');
}

export function getActorById(id) {
  return request(`/actors/${encodeURIComponent(id)}`);
}

export function createActor(data) {
  return request('/actors', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export function updateActor(id, data) {
  return request(`/actors/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export function deleteActor(id) {
  return request(`/actors/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

// MovieActors
export function getMovieActors() {
  return request('/movieActors');
}

export function getMovieActorById(id) {
  return request(`/movieActors/${encodeURIComponent(id)}`);
}

export function createMovieActor(data) {
  return request('/movieActors', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export function updateMovieActor(id, data) {
  return request(`/movieActors/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export function deleteMovieActor(id) {
  return request(`/movieActors/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

// Reviews
export function getReviews() {
  return request('/reviews');
}

export function getReviewById(id) {
  return request(`/reviews/${encodeURIComponent(id)}`);
}

export function createReview(data) {
  return request('/reviews', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export function updateReview(id, data) {
  return request(`/reviews/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export function deleteReview(id) {
  return request(`/reviews/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}
