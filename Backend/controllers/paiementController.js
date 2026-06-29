const dossierModel = require('../models/dossierModel');
const paiementModel = require('../models/paiementModel');
const { traduire } = require('../utils/i18n');

const MONTANT_CNI = 10000;

function genererReference(operateur) {
  const prefixe = operateur === 'orange_money' ? 'OM' : 'MTN';
  const alea = Math.floor(100000 + Math.random() * 900000);
  return `${prefixe}-${Date.now().toString().slice(-6)}${alea}`;
}

// POST /api/dossiers/:id/paiement  body: { operateur, numeroTelephone }
async function payer(req, res) {
  const { id } = req.params;
  const { operateur, numeroTelephone } = req.body;

  if (!['orange_money', 'mtn_momo'].includes(operateur)) {
    return res.status(400).json({ ok: false, erreur: traduire(req, 'msg_operateur_invalide') });
  }
  if (!numeroTelephone) {
    return res.status(400).json({ ok: false, erreur: traduire(req, 'msg_tel_requis') });
  }

  try {
    const dossier = await dossierModel.trouverParId(id);
    if (!dossier || dossier.UTILISATEUR_ID !== req.utilisateur.id) {
      return res.status(403).json({ ok: false, erreur: traduire(req, 'msg_acces_refuse') });
    }

    const dejaPaye = await paiementModel.trouverParDossier(id);
    if (dejaPaye && dejaPaye.STATUT === 'paye') {
      return res.status(409).json({ ok: false, erreur: traduire(req, 'msg_deja_paye') });
    }

    // --- SIMULATION du paiement Mobile Money ---
    // En production : appel à l'API Orange Money / MTN MoMo, puis vérification du statut.
    const reference = genererReference(operateur);
    await paiementModel.creer({
      dossierId: Number(id),
      montant: MONTANT_CNI,
      operateur,
      numeroTelephone,
      reference,
      statut: 'paye',
    });

    return res.status(201).json({
      ok: true,
      paiement: { montant: MONTANT_CNI, operateur, reference, statut: 'paye' },
    });
  } catch (err) {
    return res.status(500).json({ ok: false, erreur: err.message });
  }
}

// GET /api/dossiers/:id/paiement
async function etat(req, res) {
  const { id } = req.params;
  try {
    const dossier = await dossierModel.trouverParId(id);
    if (!dossier || dossier.UTILISATEUR_ID !== req.utilisateur.id) {
      return res.status(403).json({ ok: false, erreur: traduire(req, 'msg_acces_refuse') });
    }
    const paiement = await paiementModel.trouverParDossier(id);
    return res.json({ ok: true, paiement });
  } catch (err) {
    return res.status(500).json({ ok: false, erreur: err.message });
  }
}

module.exports = { payer, etat };