// ----------------------------------------------------------------------------
//  Crée un compte administrateur (pas d'inscription publique pour les admins).
//  Usage :
//    node creerAdmin.js "Nom Admin" admin@cni.cm motDePasse super_admin
//  Le dernier argument (rôle) est optionnel : 'agent' par défaut.
// ----------------------------------------------------------------------------
require('dotenv').config();
const oracledb = require('oracledb');
const bcrypt = require('bcrypt');

(async () => {
  const [, , nom, email, motDePasse, role = 'agent'] = process.argv;

  if (!nom || !email || !motDePasse) {
    console.error('Usage : node creerAdmin.js "Nom" email motDePasse [role]');
    process.exit(1);
  }

  let connection;
  try {
    const hash = await bcrypt.hash(motDePasse, 10);
    connection = await oracledb.getConnection({
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      connectString: process.env.DB_CONNECT_STRING,
    });
    await connection.execute(
      `INSERT INTO administrateurs (nom, email, mot_de_passe_hash, role)
       VALUES (:nom, :email, :hash, :role)`,
      { nom, email, hash, role },
      { autoCommit: true }
    );
    console.log(`✅ Administrateur créé : ${email} (rôle : ${role})`);
  } catch (err) {
    if (err.errorNum === 1) {
      console.error('❌ Un administrateur avec cet email existe déjà.');
    } else {
      console.error('❌ Erreur :', err.message);
    }
  } finally {
    if (connection) await connection.close();
  }
})();