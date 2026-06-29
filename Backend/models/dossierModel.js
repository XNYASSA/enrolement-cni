const oracledb = require('oracledb');
const { query } = require('../config/db');

// Crée un dossier avec l'état civil, le commissariat, le type et la priorité.
async function creer(utilisateurId, numeroDossier, infos = {}) {
  const result = await query(
    `INSERT INTO dossiers_cni
       (utilisateur_id, numero_dossier, lieu_naissance, profession, adresse,
        taille, nationalite, situation_matrimoniale, nom_pere, nom_mere,
        commissariat_id, type_demande, priorite)
     VALUES
       (:utilisateurId, :numeroDossier, :lieuNaissance, :profession, :adresse,
        :taille, :nationalite, :situationMatrimoniale, :nomPere, :nomMere,
        :commissariatId, :typeDemande, :priorite)
     RETURNING id INTO :id`,
    {
      utilisateurId,
      numeroDossier,
      lieuNaissance: infos.lieuNaissance || null,
      profession: infos.profession || null,
      adresse: infos.adresse || null,
      taille: infos.taille || null,
      nationalite: infos.nationalite || null,
      situationMatrimoniale: infos.situationMatrimoniale || null,
      nomPere: infos.nomPere || null,
      nomMere: infos.nomMere || null,
      commissariatId: infos.commissariatId || null,
      typeDemande: infos.typeDemande || null,
      priorite: infos.priorite || 'standard',
      id: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER },
    }
  );
  return { id: result.outBinds.id[0], numeroDossier, statut: 'en_attente' };
}

async function compterActifsParUtilisateur(utilisateurId) {
  const r = await query(
    `SELECT COUNT(*) AS total
       FROM dossiers_cni
      WHERE utilisateur_id = :utilisateurId
        AND statut IN ('en_attente', 'en_verification')`,
    { utilisateurId }
  );
  return r.rows[0].TOTAL;
}

async function listerParUtilisateur(utilisateurId) {
  const r = await query(
    `SELECT id, numero_dossier, statut, date_soumission,
            date_traitement, observations_admin
       FROM dossiers_cni
      WHERE utilisateur_id = :utilisateurId
      ORDER BY date_soumission DESC`,
    { utilisateurId }
  );
  return r.rows;
}

async function trouverParId(id) {
  const r = await query(
    `SELECT d.id, d.utilisateur_id, d.numero_dossier, d.statut, d.date_soumission,
            d.date_traitement, d.observations_admin,
            d.lieu_naissance, d.profession, d.adresse, d.taille, d.nationalite,
            d.situation_matrimoniale, d.nom_pere, d.nom_mere, d.commissariat_id,
            d.type_demande, d.priorite,
            co.nom AS commissariat, ce.nom AS centre_retrait, vi.nom AS ville_retrait,
            u.nom, u.prenom, u.date_naissance, u.sexe
       FROM dossiers_cni d
       JOIN utilisateurs u ON u.id = d.utilisateur_id
       LEFT JOIN commissariats   co ON co.id = d.commissariat_id
       LEFT JOIN centres_retrait ce ON ce.id = co.centre_id
       LEFT JOIN villes          vi ON vi.id = ce.ville_id
      WHERE d.id = :id`,
    { id }
  );
  return r.rows[0] || null;
}

// --- Fonctions réservées à l'espace administrateur ---

async function listerTous({ statut, recherche } = {}) {
  const binds = {};
  let sql = `
    SELECT d.id, d.numero_dossier, d.statut, d.date_soumission, d.date_traitement,
           u.id AS utilisateur_id, u.nom, u.prenom, u.email
      FROM dossiers_cni d
      JOIN utilisateurs u ON u.id = d.utilisateur_id
     WHERE 1 = 1`;
  if (statut) {
    sql += ' AND d.statut = :statut';
    binds.statut = statut;
  }
  if (recherche) {
    sql += ` AND ( UPPER(d.numero_dossier) LIKE UPPER(:r)
                OR UPPER(u.nom)            LIKE UPPER(:r)
                OR UPPER(u.prenom)         LIKE UPPER(:r)
                OR UPPER(u.email)          LIKE UPPER(:r) )`;
    binds.r = `%${recherche}%`;
  }
  sql += ' ORDER BY d.date_soumission DESC';
  const r = await query(sql, binds);
  return r.rows;
}

async function trouverAvecUtilisateur(id) {
  const r = await query(
    `SELECT d.id, d.numero_dossier, d.statut, d.date_soumission, d.date_traitement,
            d.observations_admin, d.lieu_naissance, d.profession, d.adresse, d.taille,
            d.nationalite, d.situation_matrimoniale, d.nom_pere, d.nom_mere,
            d.type_demande, d.priorite,
            co.nom AS commissariat, ce.nom AS centre_retrait, vi.nom AS ville_retrait,
            u.id AS utilisateur_id, u.nom, u.prenom, u.email, u.telephone,
            u.date_naissance, u.sexe
       FROM dossiers_cni d
       JOIN utilisateurs u ON u.id = d.utilisateur_id
       LEFT JOIN commissariats   co ON co.id = d.commissariat_id
       LEFT JOIN centres_retrait ce ON ce.id = co.centre_id
       LEFT JOIN villes          vi ON vi.id = ce.ville_id
      WHERE d.id = :id`,
    { id }
  );
  return r.rows[0] || null;
}

async function mettreAJourStatut(id, statut, observations) {
  const r = await query(
    `UPDATE dossiers_cni
        SET statut             = :statut,
            observations_admin = :observations,
            date_traitement    = SYSTIMESTAMP
      WHERE id = :id`,
    { statut, observations: observations || null, id }
  );
  return r.rowsAffected;
}

// Le citoyen renvoie un dossier rejeté : on le repasse en attente.
async function remettreEnAttente(id) {
  const r = await query(
    `UPDATE dossiers_cni
        SET statut = 'en_attente',
            observations_admin = NULL,
            date_traitement = NULL
      WHERE id = :id`,
    { id }
  );
  return r.rowsAffected;
}

module.exports = {
  creer,
  compterActifsParUtilisateur,
  listerParUtilisateur,
  trouverParId,
  listerTous,
  trouverAvecUtilisateur,
  mettreAJourStatut,
  remettreEnAttente,
};