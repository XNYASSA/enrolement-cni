// ----------------------------------------------------------------------------
//  Génère un numéro de dossier lisible : ex. CNI-2026-482910
//  Les 6 chiffres aléatoires + la contrainte UNIQUE en base garantissent
//  l'unicité (le contrôleur réessaie en cas de collision, très rare).
// ----------------------------------------------------------------------------
function genererNumeroDossier() {
  const annee = new Date().getFullYear();
  const partieAleatoire = Math.floor(100000 + Math.random() * 900000); // 6 chiffres
  return `CNI-${annee}-${partieAleatoire}`;
}

module.exports = { genererNumeroDossier };