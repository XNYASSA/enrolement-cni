const oracledb = require('oracledb');

// Renvoie chaque ligne sous forme d'objet { COLONNE: valeur } au lieu d'un tableau.
oracledb.outFormat = oracledb.OUT_FORMAT_OBJECT;

// Valide automatiquement les INSERT/UPDATE simples (pratique pendant le dev).
// Pour des transactions multi-requêtes, on gérera le commit à la main.
oracledb.autoCommit = true;

// ----------------------------------------------------------------------------
//  Crée le pool de connexions au démarrage du serveur.
//  node-oracledb 6+ fonctionne en mode "thin" (100% JavaScript) :
//  aucun Oracle Instant Client à installer, tant que ta base est en 12.1+
//  (ce qui est notre cas, le schéma utilise des colonnes IDENTITY).
// ----------------------------------------------------------------------------
async function initPool() {
  await oracledb.createPool({
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    connectString: process.env.DB_CONNECT_STRING,
    poolMin: Number(process.env.DB_POOL_MIN) || 2,
    poolMax: Number(process.env.DB_POOL_MAX) || 10,
  });
  console.log('✅ Pool de connexions Oracle créé');
}

// Ferme proprement le pool (à l'arrêt du serveur).
async function closePool() {
  await oracledb.getPool().close(10);
  console.log('🛑 Pool Oracle fermé');
}

// ----------------------------------------------------------------------------
//  Helper : emprunte une connexion au pool, exécute la requête, puis la rend.
//  À utiliser partout dans les contrôleurs au lieu de gérer les connexions
//  à la main. Les "binds" protègent contre les injections SQL.
//
//  Exemple :
//    const r = await query(
//      'SELECT * FROM utilisateurs WHERE email = :email',
//      { email: 'awa@example.com' }
//    );
// ----------------------------------------------------------------------------
async function query(sql, binds = [], options = {}) {
  let connection;
  try {
    connection = await oracledb.getConnection();
    return await connection.execute(sql, binds, options);
  } finally {
    if (connection) {
      await connection.close(); // ne ferme pas vraiment : rend la connexion au pool
    }
  }
}

module.exports = { initPool, closePool, query };