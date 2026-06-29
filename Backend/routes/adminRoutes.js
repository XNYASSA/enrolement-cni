const express = require('express');
const router = express.Router();
const { verifierAdmin } = require('../middleware/adminAuth');
const ctrl = require('../controllers/adminController');

// Route publique : connexion administrateur
router.post('/connexion', ctrl.connexion);

// Toutes les routes ci-dessous exigent un jeton ADMIN valide.
router.use(verifierAdmin);

router.get('/statistiques', ctrl.statistiques);
router.get('/dossiers', ctrl.listerDossiers);
router.get('/dossiers/:id', ctrl.detailDossier);
router.put('/dossiers/:id/statut', ctrl.changerStatut);
router.get('/utilisateurs', ctrl.listerUtilisateurs);
router.get('/documents/:id/telecharger', ctrl.telechargerDocument);
router.post('/dossiers/:id/notifier', ctrl.notifierCitoyen);

module.exports = router;