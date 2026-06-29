const oracledb = require('oracledb');
const { query } = require('../config/db');

// Enregistre une pièce justificative liée à un dossier.
async function ajouter({ utilisateurId, dossierId, typeDocument, nomFichier, cheminFichier }) {
  const result = await query(
    `INSERT INTO documents
       (utilisateur_id, dossier_id, type_document, nom_fichier, chemin_fichier)
     VALUES
       (:utilisateurId, :dossierId, :typeDocument, :nomFichier, :cheminFichier)
     RETURNING id INTO :id`,
    {
      utilisateurId,
      dossierId,
      typeDocument,
      nomFichier,
      cheminFichier,
      id: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER },
    }
  );
  return { id: result.outBinds.id[0] };
}

// Liste les documents d'un dossier.
async function listerParDossier(dossierId) {
  const r = await query(
    `SELECT id, type_document, nom_fichier, date_upload
       FROM documents
      WHERE dossier_id = :dossierId
      ORDER BY date_upload`,
    { dossierId }
  );
  return r.rows;
}

// Retrouve un document par son id (ou null) — inclut le chemin pour le téléchargement.
async function trouverParId(id) {
  const r = await query(
    `SELECT id, utilisateur_id, dossier_id, type_document, nom_fichier, chemin_fichier
       FROM documents
      WHERE id = :id`,
    { id }
  );
  return r.rows[0] || null;
}

async function supprimer(id) {
  await query(`DELETE FROM documents WHERE id = :id`, { id });
}

module.exports = { ajouter, listerParDossier, trouverParId, supprimer };