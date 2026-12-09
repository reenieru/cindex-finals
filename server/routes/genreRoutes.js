const express = require('express');
const router = express.Router();
const { requireAuth } = require('../utils/validators');

const {
  getAllGenres,
  getGenreById,
  createGenre,
  updateGenre,
  deleteGenre,
} = require('../controllers/genreController');

// GET - Retrieve all genres
router.get('/', getAllGenres);

// GET - Retrieve a genre by Firestore document ID
router.get('/:id', getGenreById);

// POST - Create a new genre
router.post('/', requireAuth, createGenre);

// PUT - Update a genre by Firestore document ID
router.put('/:id', requireAuth, updateGenre);

// DELETE - Delete a genre by Firestore document ID
router.delete('/:id', requireAuth, deleteGenre);

module.exports = router;
