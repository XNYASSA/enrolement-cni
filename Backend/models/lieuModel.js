const { query } = require('../config/db');

async function listerVilles() {
  const r = await query('SELECT id, nom FROM villes ORDER BY nom');
  return r.rows;
}
async function centresParVille(villeId) {
  const r = await query(
    'SELECT id, nom FROM centres_retrait WHERE ville_id = :villeId ORDER BY nom',
    { villeId }
  );
  return r.rows;
}
async function commissariatsParCentre(centreId) {
  const r = await query(
    'SELECT id, nom FROM commissariats WHERE centre_id = :centreId ORDER BY nom',
    { centreId }
  );
  return r.rows;
}

module.exports = { listerVilles, centresParVille, commissariatsParCentre };