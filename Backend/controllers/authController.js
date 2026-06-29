const oracledb = require('oracledb');
const crypto = require('crypto');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { query } = require('../config/db');
const utilisateurModel = require('../models/utilisateurModel');
const { envoyerEmail } = require('../utils/mailer');
const { traduire } = require('../utils/i18n');

const SALT_ROUNDS = 10;

async function inscription(req, res) {
  const { nom, prenom, dateNaissance, sexe, email, telephone, motDePasse } = req.body;

  if (!nom || !prenom || !dateNaissance || !sexe || !email || !motDePasse) {
    return res.status(400).json({ ok: false, erreur: traduire(req, 'msg_champs_manquants') });
  }

  try {
    const dejaExiste = await utilisateurModel.existeIdentite(nom, prenom, dateNaissance);
    if (dejaExiste) {
      return res.status(409).json({ ok: false, erreur: traduire(req, 'msg_identite_existe') });
    }

    const hash = await bcrypt.hash(motDePasse, SALT_ROUNDS);
    const tokenVerif = crypto.randomBytes(32).toString('hex');
    const result = await query(
      `INSERT INTO utilisateurs
         (nom, prenom, date_naissance, sexe, email, telephone, mot_de_passe_hash, token_verif)
       VALUES
         (:nom, :prenom, TO_DATE(:dateNaissance,'YYYY-MM-DD'), :sexe, :email, :telephone, :hash, :tokenVerif)
       RETURNING id INTO :id`,
      {
        nom, prenom, dateNaissance, sexe, email,
        telephone: telephone || null,
        hash, tokenVerif,
        id: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER },
      }
    );
    const nouvelId = result.outBinds.id[0];

    const lien = `${process.env.APP_URL || 'https://localhost:5173'}/verifier-email?token=${tokenVerif}`;
    envoyerEmail({
      to: email,
      sujet: traduire(req, 'email_verif_sujet'),
      html: `<p>${traduire(req, 'email_bonjour')} ${prenom} ${nom},</p>
             <p>${traduire(req, 'email_verif_intro')}</p>
             <p><a href="${lien}">${traduire(req, 'email_verif_lien')}</a></p>
             <p>${traduire(req, 'email_lien_secours')}<br>${lien}</p>
             <p>${traduire(req, 'email_signature')}</p>`,
    });

    return res.status(201).json({ ok: true, id: nouvelId, message: traduire(req, 'msg_compte_cree') });
  } catch (err) {
    if (err.errorNum === 1) {
      return res.status(409).json({ ok: false, erreur: traduire(req, 'msg_email_utilise') });
    }
    return res.status(500).json({ ok: false, erreur: err.message });
  }
}

async function connexion(req, res) {
  const { email, motDePasse } = req.body;

  if (!email || !motDePasse) {
    return res.status(400).json({ ok: false, erreur: traduire(req, 'msg_email_mdp_requis') });
  }

  try {
    const result = await query(
      `SELECT id, nom, prenom, email, mot_de_passe_hash
         FROM utilisateurs
        WHERE email = :email`,
      { email }
    );

    const utilisateur = result.rows[0];
    if (!utilisateur) {
      return res.status(401).json({ ok: false, erreur: traduire(req, 'msg_identifiants_invalides') });
    }

    const motDePasseOk = await bcrypt.compare(motDePasse, utilisateur.MOT_DE_PASSE_HASH);
    if (!motDePasseOk) {
      return res.status(401).json({ ok: false, erreur: traduire(req, 'msg_identifiants_invalides') });
    }

    const token = jwt.sign(
      { id: utilisateur.ID, email: utilisateur.EMAIL },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '2h' }
    );

    return res.json({
      ok: true,
      token,
      utilisateur: { id: utilisateur.ID, nom: utilisateur.NOM, prenom: utilisateur.PRENOM, email: utilisateur.EMAIL },
    });
  } catch (err) {
    return res.status(500).json({ ok: false, erreur: err.message });
  }
}

async function verifierEmail(req, res) {
  const { token } = req.body;
  if (!token) {
    return res.status(400).json({ ok: false, erreur: traduire(req, 'msg_jeton_manquant') });
  }
  try {
    const lignes = await utilisateurModel.verifierEmail(token);
    if (lignes === 0) {
      return res.status(400).json({ ok: false, erreur: traduire(req, 'msg_lien_invalide_utilise') });
    }
    return res.json({ ok: true, message: traduire(req, 'msg_email_verifie') });
  } catch (err) {
    return res.status(500).json({ ok: false, erreur: err.message });
  }
}

async function motDePasseOublie(req, res) {
  const { email } = req.body;
  if (!email) {
    return res.status(400).json({ ok: false, erreur: traduire(req, 'msg_email_requis') });
  }
  try {
    const token = crypto.randomBytes(32).toString('hex');
    const lignes = await utilisateurModel.enregistrerTokenReset(email, token);
    if (lignes > 0) {
      const lien = `${process.env.APP_URL || 'https://localhost:5173'}/reinitialiser-mot-de-passe?token=${token}`;
      envoyerEmail({
        to: email,
        sujet: traduire(req, 'email_reset_sujet'),
        html: `<p>${traduire(req, 'email_bonjour')},</p>
               <p>${traduire(req, 'email_reset_intro')}</p>
               <p><a href="${lien}">${traduire(req, 'email_reset_lien')}</a></p>
               <p>${traduire(req, 'email_reset_ignore')}</p>
               <p>${traduire(req, 'email_signature')}</p>`,
      });
    }
    return res.json({ ok: true, message: traduire(req, 'msg_reset_envoye') });
  } catch (err) {
    return res.status(500).json({ ok: false, erreur: err.message });
  }
}

async function reinitialiserMotDePasse(req, res) {
  const { token, motDePasse } = req.body;
  if (!token || !motDePasse) {
    return res.status(400).json({ ok: false, erreur: traduire(req, 'msg_jeton_mdp_requis') });
  }
  if (motDePasse.length < 6) {
    return res.status(400).json({ ok: false, erreur: traduire(req, 'msg_mdp_court') });
  }
  try {
    const hash = await bcrypt.hash(motDePasse, SALT_ROUNDS);
    const lignes = await utilisateurModel.reinitialiserMotDePasse(token, hash);
    if (lignes === 0) {
      return res.status(400).json({ ok: false, erreur: traduire(req, 'msg_lien_invalide_expire') });
    }
    return res.json({ ok: true, message: traduire(req, 'msg_mdp_reinitialise') });
  } catch (err) {
    return res.status(500).json({ ok: false, erreur: err.message });
  }
}

module.exports = { inscription, connexion, verifierEmail, motDePasseOublie, reinitialiserMotDePasse };