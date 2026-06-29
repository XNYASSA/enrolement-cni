// Script jetable : lance `npm run test:db` pour vérifier la connexion Oracle
// AVANT de t'occuper du reste. Si SYSDATE s'affiche, le lien fonctionne.
require('dotenv').config();
const oracledb = require('oracledb');

(async () => {
  let connection;
  try {
    connection = await oracledb.getConnection({
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      connectString: process.env.DB_CONNECT_STRING,
    });
    const r = await connection.execute('SELECT SYSDATE FROM dual');
    console.log('✅ Connexion Oracle OK — date serveur :', r.rows[0][0]);
  } catch (err) {
    console.error('❌ Échec de connexion :', err.message);
    console.error('   Vérifie DB_USER, DB_PASSWORD et DB_CONNECT_STRING dans .env');
  } finally {
    if (connection) await connection.close();
  }
})();