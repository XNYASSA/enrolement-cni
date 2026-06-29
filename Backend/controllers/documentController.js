const fs = require('fs');
const dossierModel = require('../models/dossierModel');
const documentModel = require('../models/documentModel');
const { traduire } = require('../utils/i18n');

const TYPES_DOCUMENT = [
  'acte_naissance',
  'photo_identite',
  'justificatif_residence',
  'certificat_nationalite',
  'autre',
  'photo_faciale',
  'video_verification',
  'empreinte_pouce_gauche',
  'empreinte_pouce_droit',
];


//  POST /api/dossiers/:dossierId/documents  (protégé)
//  Le fichier arrive dans le champ de formulaire "fichier" (géré par Multer).
//  Le type de pièce arrive dans le champ "typeDocument".

async function televerser(req, res) {
  const { dossierId } = req.params;
  const { typeDocument } = req.body;

  if (!req.file) {
    return res.status(400).json({ ok: false, erreur: traduire(req, 'msg_aucun_fichier') });
  }
  if (!TYPES_DOCUMENT.includes(typeDocument)) {
    fs.unlink(req.file.path, () => {}); // évite de laisser un fichier orphelin
    return res.status(400).json({ ok: false, erreur: traduire(req, 'msg_type_doc_invalide') });
  }

  try {
    const dossier = await dossierModel.trouverParId(dossierId);

    // Contrôle d'accès : le dossier doit exister et appartenir au citoyen.
    if (!dossier || dossier.UTILISATEUR_ID !== req.utilisateur.id) {
      fs.unlink(req.file.path, () => {});
      return res.status(403).json({ ok: false, erreur: traduire(req, 'msg_acces_refuse') });
    }
    // On n'ajoute des pièces qu'à un dossier encore modifiable.
    if (!['en_attente', 'rejete'].includes(dossier.STATUT)) {
      fs.unlink(req.file.path, () => {});
      return res.status(409).json({ ok: false, erreur: traduire(req, 'msg_dossier_non_modifiable') });
    }

    const doc = await documentModel.ajouter({
      utilisateurId: req.utilisateur.id,
      dossierId: dossier.ID,
      typeDocument,
      nomFichier: req.file.originalname,
      cheminFichier: req.file.path,
    });

    return res.status(201).json({
      ok: true,
      document: { id: doc.id, typeDocument, nomFichier: req.file.originalname },
    });
  } catch (err) {
    fs.unlink(req.file.path, () => {});
    return res.status(500).json({ ok: false, erreur: err.message });
  }
}


//  GET /api/documents/:id/telecharger  (protégé)
//  Renvoie le fichier au propriétaire du document.

async function telecharger(req, res) {
  try {
    const doc = await documentModel.trouverParId(req.params.id);
    if (!doc || doc.UTILISATEUR_ID !== req.utilisateur.id) {
      return res.status(403).json({ ok: false, erreur: traduire(req, 'msg_acces_refuse') });
    }
    if (!fs.existsSync(doc.CHEMIN_FICHIER)) {
      return res.status(404).json({ ok: false, erreur: traduire(req, 'msg_fichier_introuvable') });
    }
    return res.download(doc.CHEMIN_FICHIER, doc.NOM_FICHIER);
  } catch (err) {
    return res.status(500).json({ ok: false, erreur: err.message });
  }
}

// DELETE /api/documents/:id — le citoyen supprime une de ses pièces (avant vérification)
async function supprimer(req, res) {
  try {
    const doc = await documentModel.trouverParId(req.params.id);
    if (!doc || doc.UTILISATEUR_ID !== req.utilisateur.id) {
      return res.status(403).json({ ok: false, erreur: traduire(req, 'msg_acces_refuse') });
    }
    const dossier = await dossierModel.trouverParId(doc.DOSSIER_ID);
    if (!dossier || !['en_attente', 'rejete'].includes(dossier.STATUT)) {
      return res.status(409).json({ ok: false, erreur: traduire(req, 'msg_dossier_non_modifiable') });
    }
    if (doc.CHEMIN_FICHIER && fs.existsSync(doc.CHEMIN_FICHIER)) {
      fs.unlink(doc.CHEMIN_FICHIER, () => {});
    }
    await documentModel.supprimer(doc.ID);
    return res.json({ ok: true, message: traduire(req, 'msg_piece_supprimee') });
  } catch (err) {
    return res.status(500).json({ ok: false, erreur: err.message });
  }
}

module.exports = { televerser, telecharger, supprimer };