const express = require('express');
const router = express.Router();
const { verifierToken } = require('../middleware/auth');
const { telecharger, supprimer } = require('../controllers/documentController');

router.get('/:id/telecharger', verifierToken, telecharger);
router.delete('/:id', verifierToken, supprimer);

module.exports = router;