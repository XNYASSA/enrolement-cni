const express = require('express');
const router = express.Router();
const { verifierToken } = require('../middleware/auth');
const upload = require('../middleware/upload');
const { creerDossier, mesDossiers, detailDossier, resoumettre, historiqueDossier } = require('../controllers/dossierController');
const { televerser } = require('../controllers/documentController');
const { payer, etat } = require('../controllers/paiementController');

router.use(verifierToken);

router.post('/', creerDossier);
router.get('/', mesDossiers);
router.get('/:id', detailDossier);
router.get('/:id/historique', historiqueDossier);
router.post('/:dossierId/documents', upload.single('fichier'), televerser);

router.post('/:id/resoumettre', resoumettre);

router.post('/:id/paiement', payer);
router.get('/:id/paiement', etat);

module.exports = router;