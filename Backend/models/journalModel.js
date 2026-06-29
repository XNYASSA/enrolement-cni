const { query } = require('../config/db');

// Enregistre une action administrative.
async function ajouter({ administrateurId, dossierId, action, details }) {
  await query(
    `INSERT INTO journal_actions (administrateur_id, dossier_id, action, details)
     VALUES (:administrateurId, :dossierId, :action, :details)`,
    {
      administrateurId,
      dossierId: dossierId || null,
      action,
      details: details || null,
    }
  );
}

// Renvoie les actions les plus récentes (pour le tableau de bord).
async function listerRecents(limite = 50) {
  const r = await query(
    `SELECT j.id, j.action, j.details, j.date_action, j.dossier_id,
            a.nom AS admin_nom
       FROM journal_actions j
       JOIN administrateurs a ON a.id = j.administrateur_id
      ORDER BY j.date_action DESC
      FETCH FIRST :limite ROWS ONLY`,
    { limite }
  );
  return r.rows;
}
// Historique des actions sur un dossier (pour le suivi citoyen)
async function listerParDossier(dossierId) {
  const r = await query(
    `SELECT action, details, date_action
       FROM journal_actions
      WHERE dossier_id = :dossierId
      ORDER BY date_action ASC`,
    { dossierId }
  );
  return r.rows;
}

module.exports = { ajouter, listerRecents };