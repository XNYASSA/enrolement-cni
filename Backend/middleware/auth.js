const jwt = require('jsonwebtoken');

// ----------------------------------------------------------------------------
//  Middleware : protège une route en exigeant un jeton JWT valide.
//  Le frontend doit envoyer l'en-tête :  Authorization: Bearer <token>
//  À placer devant toute route réservée aux utilisateurs connectés.
// ----------------------------------------------------------------------------
function verifierToken(req, res, next) {
  const entete = req.headers.authorization || '';
  const token = entete.startsWith('Bearer ') ? entete.slice(7) : null;

  if (!token) {
    return res.status(401).json({ ok: false, erreur: 'Jeton manquant.' });
  }

  try {
    const charge = jwt.verify(token, process.env.JWT_SECRET);
    req.utilisateur = charge; // { id, email } accessible dans la route suivante
    next();
  } catch (err) {
    return res.status(401).json({ ok: false, erreur: 'Jeton invalide ou expiré.' });
  }
}

module.exports = { verifierToken };