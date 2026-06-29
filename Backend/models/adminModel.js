const { query } = require('../config/db');

// Retrouve un admin par email (pour la connexion).
async function trouverParEmail(email) {
  const r = await query(
    `SELECT id, nom, email, mot_de_passe_hash, role
       FROM administrateurs
      WHERE email = :email`,
    { email }
  );
  return r.rows[0] || null;
}

// Calcule les chiffres du tableau de bord en une seule requête.
async function statistiques() {
  const dossiers = await query(
    `SELECT
        COUNT(*) AS total,
        NVL(SUM(CASE WHEN statut = 'en_attente'     THEN 1 ELSE 0 END), 0) AS en_attente,
        NVL(SUM(CASE WHEN statut = 'en_verification' THEN 1 ELSE 0 END), 0) AS en_verification,
        NVL(SUM(CASE WHEN statut = 'valide'         THEN 1 ELSE 0 END), 0) AS valide,
        NVL(SUM(CASE WHEN statut = 'rejete'         THEN 1 ELSE 0 END), 0) AS rejete
       FROM dossiers_cni`
  );
  const utilisateurs = await query('SELECT COUNT(*) AS total FROM utilisateurs');

  const d = dossiers.rows[0];
  return {
    totalUtilisateurs: utilisateurs.rows[0].TOTAL,
    totalDossiers: d.TOTAL,
    enAttente: d.EN_ATTENTE,
    enVerification: d.EN_VERIFICATION,
    valides: d.VALIDE,
    rejetes: d.REJETE,
  };
}

module.exports = { trouverParEmail, statistiques };