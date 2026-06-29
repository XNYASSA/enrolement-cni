const { body, validationResult } = require('express-validator');
const { traduire } = require('../utils/i18n');

// Renvoie la 1ère erreur de validation, sinon passe à la suite
function verifierValidation(req, res, next) {
  const erreurs = validationResult(req);
  if (!erreurs.isEmpty()) {
    return res.status(400).json({ ok: false, erreur: erreurs.array()[0].msg });
  }
  next();
}

// Petit raccourci : message traduit selon la langue de la requête
const m = (cle) => (value, { req }) => traduire(req, cle);

// Règles : inscription
const reglesInscription = [
  body('nom').trim().notEmpty().withMessage(m('val_nom_requis')).bail().isLength({ max: 100 }).withMessage(m('val_nom_long')),
  body('prenom').trim().notEmpty().withMessage(m('val_prenom_requis')).bail().isLength({ max: 100 }).withMessage(m('val_prenom_long')),
  body('email').trim().notEmpty().withMessage(m('val_email_requis')).bail().isEmail().withMessage(m('val_email_invalide')),
  body('motDePasse').isLength({ min: 6 }).withMessage(m('msg_mdp_court')),
  body('dateNaissance').notEmpty().withMessage(m('val_date_requise')).bail().isISO8601().withMessage(m('val_date_invalide')),
  body('sexe').trim().notEmpty().withMessage(m('val_sexe_requis')),
  body('telephone').optional({ checkFalsy: true }).trim().isLength({ max: 20 }).withMessage(m('val_tel_invalide')),
];

// Règles : connexion
const reglesConnexion = [
  body('email').trim().notEmpty().withMessage(m('val_email_requis')).bail().isEmail().withMessage(m('val_email_invalide')),
  body('motDePasse').notEmpty().withMessage(m('val_mdp_requis')),
];

module.exports = { verifierValidation, reglesInscription, reglesConnexion };