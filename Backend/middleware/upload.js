const multer = require('multer');
const path = require('path');
const fs = require('fs');

const DOSSIER_UPLOADS = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(DOSSIER_UPLOADS)) {
  fs.mkdirSync(DOSSIER_UPLOADS, { recursive: true });
}

const stockage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, DOSSIER_UPLOADS),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    const base = path.basename(file.originalname, ext).replace(/[^a-zA-Z0-9_-]/g, '_');
    cb(null, `${Date.now()}_${base}${ext}`);
  },
});

// Documents (PDF/images) + capture biométrique (vidéo webm/mp4)
const TYPES_AUTORISES = ['application/pdf', 'image/jpeg', 'image/png', 'video/webm', 'video/mp4'];
function filtre(req, file, cb) {
  if (TYPES_AUTORISES.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Type de fichier non autorisé (PDF, JPG, PNG, ou vidéo WEBM/MP4).'));
  }
}

const upload = multer({
  storage: stockage,
  fileFilter: filtre,
  limits: { fileSize: 20 * 1024 * 1024 }, // 20 Mo (pour la vidéo de vérification)
});

module.exports = upload;