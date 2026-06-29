const { query } = require('../config/db');

// Liste tous les citoyens inscrits (pour la gestion des utilisateurs côté admin).
async function listerTous() {
  const r = await query(
    `SELECT id, nom, prenom, email, telephone, date_creation
       FROM utilisateurs
      ORDER BY date_creation DESC`
  );
  return r.rows;
}

// Anti-duplication : vrai si une personne avec ce nom + prénom + date de naissance existe déjà.
async function existeIdentite(nom, prenom, dateNaissance) {
  const r = await query(
    `SELECT COUNT(*) AS total
       FROM utilisateurs
      WHERE UPPER(TRIM(nom))    = UPPER(TRIM(:nom))
        AND UPPER(TRIM(prenom)) = UPPER(TRIM(:prenom))
        AND TRUNC(date_naissance) = TRUNC(TO_DATE(:dateNaissance, 'YYYY-MM-DD'))`,
    { nom, prenom, dateNaissance }
  );
  return r.rows[0].TOTAL > 0;
}

// Statut de vérification de l'e-mail d'un utilisateur
async function estVerifie(id) {
  const r = await query(`SELECT email_verifie FROM utilisateurs WHERE id = :id`, { id });
  return r.rows[0] && r.rows[0].EMAIL_VERIFIE === 1;
}

// Valide le compte à partir du jeton reçu par e-mail
async function verifierEmail(token) {
  const r = await query(
    `UPDATE utilisateurs
        SET email_verifie = 1, token_verif = NULL
      WHERE token_verif = :token AND email_verifie = 0`,
    { token }
  );
  return r.rowsAffected;
}

// Mot de passe oublié : enregistre un jeton de réinitialisation (valable 1 h)
async function enregistrerTokenReset(email, token) {
  const r = await query(
    `UPDATE utilisateurs
        SET token_reset = :token,
            token_reset_expire = SYSTIMESTAMP + INTERVAL '1' HOUR
      WHERE email = :email`,
    { token, email }
  );
  return r.rowsAffected; // 1 si l'e-mail existe, 0 sinon
}

// Réinitialise le mot de passe à partir d'un jeton valide et non expiré
async function reinitialiserMotDePasse(token, hash) {
  const r = await query(
    `UPDATE utilisateurs
        SET mot_de_passe_hash = :hash,
            token_reset = NULL,
            token_reset_expire = NULL
      WHERE token_reset = :token
        AND token_reset_expire > SYSTIMESTAMP`,
    { hash, token }
  );
  return r.rowsAffected; // 1 si OK, 0 si invalide/expiré
}
module.exports = {
    listerTous,
    existeIdentite,
    estVerifie,
    reinitialiserMotDePasse
};