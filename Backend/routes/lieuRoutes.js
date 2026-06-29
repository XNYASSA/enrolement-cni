const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/lieuController');

router.get('/villes', ctrl.villes);
router.get('/villes/:villeId/centres', ctrl.centres);
router.get('/centres/:centreId/commissariats', ctrl.commissariats);

module.exports = router;