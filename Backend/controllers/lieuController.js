const lieuModel = require('../models/lieuModel');

async function villes(req, res) {
  try { return res.json({ ok: true, villes: await lieuModel.listerVilles() }); }
  catch (err) { return res.status(500).json({ ok: false, erreur: err.message }); }
}
async function centres(req, res) {
  try { return res.json({ ok: true, centres: await lieuModel.centresParVille(req.params.villeId) }); }
  catch (err) { return res.status(500).json({ ok: false, erreur: err.message }); }
}
async function commissariats(req, res) {
  try { return res.json({ ok: true, commissariats: await lieuModel.commissariatsParCentre(req.params.centreId) }); }
  catch (err) { return res.status(500).json({ ok: false, erreur: err.message }); }
}

module.exports = { villes, centres, commissariats };