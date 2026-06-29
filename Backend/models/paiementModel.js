const oracledb = require('oracledb');
const { query } = require('../config/db');

async function creer({ dossierId, montant, operateur, numeroTelephone, reference, statut }) {
  const result = await query(
    `INSERT INTO paiements
       (dossier_id, montant, operateur, numero_telephone, reference, statut)
     VALUES (:dossierId, :montant, :operateur, :numeroTelephone, :reference, :statut)
     RETURNING id INTO :id`,
    {
      dossierId, montant, operateur, numeroTelephone, reference, statut,
      id: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER },
    }
  );
  return { id: result.outBinds.id[0] };
}

async function trouverParDossier(dossierId) {
  const r = await query(
    `SELECT id, dossier_id, montant, operateur, numero_telephone, reference, statut, date_paiement
       FROM paiements
      WHERE dossier_id = :dossierId
      ORDER BY id DESC
      FETCH FIRST 1 ROWS ONLY`,
    { dossierId }
  );
  return r.rows[0] || null;
}

module.exports = { creer, trouverParDossier };