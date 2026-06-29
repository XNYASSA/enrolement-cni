const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const fs = require('fs');
const adminModel = require('../models/adminModel');
const dossierModel = require('../models/dossierModel');
const documentModel = require('../models/documentModel');
const utilisateurModel = require('../models/utilisateurModel');
const journalModel = require('../models/journalModel');
const paiementModel = require('../models/paiementModel');
const { notifierStatut, notifierMessage } = require('../utils/notifications');
const { traduire } = require('../utils/i18n');

const STATUTS = ['en_attente', 'en_verification', 'valide', 'rejete', 'cni_produite'];

async function connexion(req, res) {
  const { email, motDePasse } = req.body;
  if (!email || !motDePasse) {
    return res.status(400).json({ ok: false, erreur: traduire(req, 'msg_email_mdp_requis') });
  }
  try {
    const admin = await adminModel.trouverParEmail(email);
    if (!admin) return res.status(401).json({ ok: false, erreur: traduire(req, 'msg_identifiants_invalides') });
    const motDePasseOk = await bcrypt.compare(motDePasse, admin.MOT_DE_PASSE_HASH);
    if (!motDePasseOk) return res.status(401).json({ ok: false, erreur: traduire(req, 'msg_identifiants_invalides') });
    const token = jwt.sign(
      { id: admin.ID, email: admin.EMAIL, role: admin.ROLE, type: 'admin' },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '2h' }
    );
    return res.json({ ok: true, token, admin: { id: admin.ID, nom: admin.NOM, email: admin.EMAIL, role: admin.ROLE } });
  } catch (err) {
    return res.status(500).json({ ok: false, erreur: err.message });
  }
}

async function statistiques(req, res) {
  try {
    const stats = await adminModel.statistiques();
    const journal = await journalModel.listerRecents(10);
    return res.json({ ok: true, stats, journal });
  } catch (err) {
    return res.status(500).json({ ok: false, erreur: err.message });
  }
}

async function listerDossiers(req, res) {
  try {
    const { statut, recherche } = req.query;
    if (statut && !STATUTS.includes(statut)) {
      return res.status(400).json({ ok: false, erreur: traduire(req, 'msg_statut_filtre_invalide') });
    }
    const dossiers = await dossierModel.listerTous({ statut, recherche });
    return res.json({ ok: true, dossiers });
  } catch (err) {
    return res.status(500).json({ ok: false, erreur: err.message });
  }
}

async function detailDossier(req, res) {
  try {
    const dossier = await dossierModel.trouverAvecUtilisateur(req.params.id);
    if (!dossier) return res.status(404).json({ ok: false, erreur: traduire(req, 'msg_dossier_introuvable') });
    const documents = await documentModel.listerParDossier(dossier.ID);
    return res.json({ ok: true, dossier, documents });
  } catch (err) {
    return res.status(500).json({ ok: false, erreur: err.message });
  }
}

async function changerStatut(req, res) {
  const { id } = req.params;
  const { statut, observations } = req.body;

  if (!STATUTS.includes(statut)) {
    return res.status(400).json({ ok: false, erreur: traduire(req, 'msg_statut_invalide') });
  }
  try {
    if (statut === 'valide' || statut === 'cni_produite') {
      const pieces = await documentModel.listerParDossier(id);
      const aPhoto = pieces.some((p) => p.TYPE_DOCUMENT === 'photo_faciale');
      const aVideo = pieces.some((p) => p.TYPE_DOCUMENT === 'video_verification');
      const aPouceDroit = pieces.some((p) => p.TYPE_DOCUMENT === 'empreinte_pouce_droit');
      const aPouceGauche = pieces.some((p) => p.TYPE_DOCUMENT === 'empreinte_pouce_gauche');
      if (!aPhoto || !aVideo || !aPouceDroit || !aPouceGauche) {
        return res.status(400).json({ ok: false, erreur: traduire(req, 'msg_biometrie_manquante') });
      }
      const paiement = await paiementModel.trouverParDossier(id);
      if (!paiement || paiement.STATUT !== 'paye') {
        return res.status(400).json({ ok: false, erreur: traduire(req, 'msg_paiement_manquant') });
      }
    }

    const maj = await dossierModel.mettreAJourStatut(id, statut, observations);
    if (maj === 0) return res.status(404).json({ ok: false, erreur: traduire(req, 'msg_dossier_introuvable') });

    await journalModel.ajouter({
      administrateurId: req.admin.id,
      dossierId: Number(id),
      action: statut,
      details: observations || null,
    });

    if (['valide', 'rejete', 'cni_produite'].includes(statut)) {
      const d = await dossierModel.trouverAvecUtilisateur(id);
      notifierStatut(d, statut, observations);
    }

    return res.json({ ok: true, message: traduire(req, 'msg_dossier_maj') });
  } catch (err) {
    return res.status(500).json({ ok: false, erreur: err.message });
  }
}

async function listerUtilisateurs(req, res) {
  try {
    const utilisateurs = await utilisateurModel.listerTous();
    return res.json({ ok: true, utilisateurs });
  } catch (err) {
    return res.status(500).json({ ok: false, erreur: err.message });
  }
}

async function telechargerDocument(req, res) {
  try {
    const doc = await documentModel.trouverParId(req.params.id);
    if (!doc) return res.status(404).json({ ok: false, erreur: traduire(req, 'msg_document_introuvable') });
    if (!fs.existsSync(doc.CHEMIN_FICHIER)) {
      return res.status(404).json({ ok: false, erreur: traduire(req, 'msg_fichier_introuvable') });
    }
    return res.download(doc.CHEMIN_FICHIER, doc.NOM_FICHIER);
  } catch (err) {
    return res.status(500).json({ ok: false, erreur: err.message });
  }
}

async function notifierCitoyen(req, res) {
  const { id } = req.params;
  const { message } = req.body;
  try {
    const d = await dossierModel.trouverAvecUtilisateur(id);
    if (!d) return res.status(404).json({ ok: false, erreur: traduire(req, 'msg_dossier_introuvable') });
    if (!d.EMAIL && !d.TELEPHONE) {
      return res.status(400).json({ ok: false, erreur: traduire(req, 'msg_pas_contact') });
    }
    notifierMessage(d, message);
    return res.json({ ok: true, message: traduire(req, 'msg_notif_envoyee') });
  } catch (err) {
    return res.status(500).json({ ok: false, erreur: err.message });
  }
}

module.exports = {
  connexion,
  statistiques,
  listerDossiers,
  detailDossier,
  changerStatut,
  listerUtilisateurs,
  telechargerDocument,
  notifierCitoyen,
};