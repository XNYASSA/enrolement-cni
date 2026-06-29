const express = require('express');
const router = express.Router();
const { inscription, connexion, verifierEmail, motDePasseOublie, reinitialiserMotDePasse } = require('../controllers/authController');
const { verifierToken } = require('../middleware/auth');
const { verifierValidation, reglesInscription, reglesConnexion } = require('../middleware/validation');


// Routes publiques
router.post('/inscription', reglesInscription, verifierValidation, inscription);
router.post('/connexion', reglesConnexion, verifierValidation, connexion);
router.post('/verifier-email', verifierEmail);
router.post('/mot-de-passe-oublie', motDePasseOublie);
router.post('/reinitialiser-mot-de-passe', reinitialiserMotDePasse);

// Route protégée d'exemple : nécessite un jeton valide.
router.get('/profil', verifierToken, (req, res) => {
  res.json({ ok: true, utilisateur: req.utilisateur });
});

module.exports = router;