const jwt = require('jsonwebtoken');

// ----------------------------------------------------------------------------
//  Protège les routes réservées aux administrateurs.
//  Le jeton admin contient { type: 'admin', role, id, email } — on vérifie le
//  type pour qu'un jeton de citoyen ne donne JAMAIS accès à l'espace admin.
// ----------------------------------------------------------------------------
function verifierAdmin(req, res, next) {
  const entete = req.headers.authorization || '';
  const token = entete.startsWith('Bearer ') ? entete.slice(7) : null;

  if (!token) {
    return res.status(401).json({ ok: false, erreur: 'Jeton manquant.' });
  }

  try {
    const charge = jwt.verify(token, process.env.JWT_SECRET);
    if (charge.type !== 'admin') {
      return res.status(403).json({ ok: false, erreur: 'Accès réservé aux administrateurs.' });
    }
    req.admin = charge; // { id, email, role, type }
    next();
  } catch (err) {
    return res.status(401).json({ ok: false, erreur: 'Jeton invalide ou expiré.' });
  }
}

// ----------------------------------------------------------------------------
//  Optionnel : restreindre une route à certains rôles.
//  Exemple : router.delete('/x', verifierAdmin, exigerRole('super_admin'), ...)
// ----------------------------------------------------------------------------
function exigerRole(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.admin.role)) {
      return res.status(403).json({ ok: false, erreur: 'Privilèges insuffisants.' });
    }
    next();
  };
}

module.exports = { verifierAdmin, exigerRole };