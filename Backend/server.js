require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const { initPool, closePool, query } = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const dossierRoutes = require('./routes/dossierRoutes');
const documentRoutes = require('./routes/documentRoutes');
const adminRoutes = require('./routes/adminRoutes');

const app = express();
app.use(helmet());
app.use(cors());
app.use(express.json());

// Limiteur anti-brute-force : tentatives de connexion / réinitialisation
const limiteurConnexion = rateLimit({
  windowMs: 15 * 60 * 1000, // fenêtre de 15 minutes
  max: 10,                  // 10 tentatives par IP sur cette fenêtre
  standardHeaders: true,
  legacyHeaders: false,
  message: { ok: false, erreur: 'Trop de tentatives. Réessayez dans quelques minutes.' },
});
app.use('/api/auth/connexion', limiteurConnexion);
app.use('/api/auth/mot-de-passe-oublie', limiteurConnexion);
app.use('/api/admin/connexion', limiteurConnexion);


//  Routes de l'API

app.use('/api/auth', authRoutes);          // citoyen : inscription, connexion
app.use('/api/dossiers', dossierRoutes);   // citoyen : dossiers + upload
app.use('/api/documents', documentRoutes); // citoyen : téléchargement
app.use('/api/admin', adminRoutes);        // administrateur : tout l'espace admin
app.use('/api/lieux', require('./routes/lieuRoutes'));
// Route de test : vérifie que la base répond.
app.get('/api/sante', async (req, res) => {
  try {
    const result = await query('SELECT COUNT(*) AS total FROM utilisateurs');
    res.json({ ok: true, utilisateurs: result.rows[0].TOTAL });
  } catch (err) {
    res.status(500).json({ ok: false, erreur: err.message });
  }
});


//  Gestionnaire d'erreurs global (erreurs Multer, erreurs non gérées).
//  Doit être déclaré APRÈS les routes.

app.use((err, req, res, next) => {
  console.error('Erreur :', err.message);
  res.status(400).json({ ok: false, erreur: err.message });
});

const PORT = process.env.PORT || 3000;

async function demarrer() {
  await initPool();
  app.listen(PORT, () => {
    console.log(`🚀 API en écoute sur http://localhost:${PORT}`);
  });
}

demarrer().catch((err) => {
  console.error('Échec du démarrage :', err);
  process.exit(1);
});

// Fermeture propre du pool quand on arrête le serveur (Ctrl+C).
process.on('SIGINT', async () => {
  try {
    await closePool();
  } finally {
    process.exit(0);
  }
});