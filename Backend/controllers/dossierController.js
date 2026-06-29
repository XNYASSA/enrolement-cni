const { genererNumeroDossier } = require('../utils/genererNumeroDossier');
const dossierModel = require('../models/dossierModel');
const documentModel = require('../models/documentModel');
const utilisateurModel = require('../models/utilisateurModel');
const { envoyerEmail } = require('../utils/mailer');
const journalModel = require('../models/journalModel');
const { traduire } = require('../utils/i18n');

// POST /api/dossiers — crée un dossier (protégé)
async function creerDossier(req, res) {
  const utilisateurId = req.utilisateur.id;
  const infos = req.body;
  try {
    const verifie = await utilisateurModel.estVerifie(utilisateurId);
    if (!verifie) {
      return res.status(403).json({ ok: false, erreur: traduire(req, 'msg_verif_email_requise') });
    }

    const actifs = await dossierModel.compterActifsParUtilisateur(utilisateurId);
    if (actifs > 0) {
      return res.status(409).json({ ok: false, erreur: traduire(req, 'msg_dossier_en_cours') });
    }

    let nouveau;
    for (let tentative = 0; tentative < 3; tentative++) {
      try {
        nouveau = await dossierModel.creer(utilisateurId, genererNumeroDossier(), infos);
        break;
      } catch (err) {
        if (err.errorNum === 1 && tentative < 2) continue;
        throw err;
      }
    }

    envoyerEmail({
      to: req.utilisateur.email,
      sujet: `${traduire(req, 'email_accuse_sujet')} — ${nouveau.numeroDossier}`,
      html: `<p>${traduire(req, 'email_bonjour')},</p>
             <p>${traduire(req, 'email_accuse_recu')}</p>
             <p>${traduire(req, 'email_accuse_numero')} <b>${nouveau.numeroDossier}</b></p>
             <p>${traduire(req, 'email_accuse_suivi')}</p>
             <p>${traduire(req, 'email_signature')}</p>`,
    });

    return res.status(201).json({ ok: true, dossier: nouveau });
  } catch (err) {
    return res.status(500).json({ ok: false, erreur: err.message });
  }
}

// GET /api/dossiers — les dossiers du citoyen connecté
async function mesDossiers(req, res) {
  try {
    const dossiers = await dossierModel.listerParUtilisateur(req.utilisateur.id);
    return res.json({ ok: true, dossiers });
  } catch (err) {
    return res.status(500).json({ ok: false, erreur: err.message });
  }
}

// GET /api/dossiers/:id — détail + documents (propriétaire)
async function detailDossier(req, res) {
  try {
    const dossier = await dossierModel.trouverParId(req.params.id);
    if (!dossier) {
      return res.status(404).json({ ok: false, erreur: traduire(req, 'msg_dossier_introuvable') });
    }
    if (dossier.UTILISATEUR_ID !== req.utilisateur.id) {
      return res.status(403).json({ ok: false, erreur: traduire(req, 'msg_acces_refuse') });
    }
    const documents = await documentModel.listerParDossier(dossier.ID);
    return res.json({ ok: true, dossier, documents });
  } catch (err) {
    return res.status(500).json({ ok: false, erreur: err.message });
  }
}

// POST /api/dossiers/:id/resoumettre — renvoi d'un dossier rejeté
async function resoumettre(req, res) {
  try {
    const dossier = await dossierModel.trouverParId(req.params.id);
    if (!dossier || dossier.UTILISATEUR_ID !== req.utilisateur.id) {
      return res.status(403).json({ ok: false, erreur: traduire(req, 'msg_acces_refuse') });
    }
    if (dossier.STATUT !== 'rejete') {
      return res.status(409).json({ ok: false, erreur: traduire(req, 'msg_seul_rejete_renvoye') });
    }
    await dossierModel.remettreEnAttente(dossier.ID);
    return res.json({ ok: true, message: traduire(req, 'msg_dossier_renvoye') });
  } catch (err) {
    return res.status(500).json({ ok: false, erreur: err.message });
  }
}

// GET /api/dossiers/:id/historique — frise de suivi (propriétaire)
async function historiqueDossier(req, res) {
  try {
    const dossier = await dossierModel.trouverParId(req.params.id);
    if (!dossier || dossier.UTILISATEUR_ID !== req.utilisateur.id) {
      return res.status(403).json({ ok: false, erreur: traduire(req, 'msg_acces_refuse') });
    }
    const historique = await journalModel.listerParDossier(dossier.ID);
    return res.json({ ok: true, dateSoumission: dossier.DATE_SOUMISSION, historique });
  } catch (err) {
    return res.status(500).json({ ok: false, erreur: err.message });
  }
}

module.exports = { creerDossier, mesDossiers, detailDossier, resoumettre, historiqueDossier };