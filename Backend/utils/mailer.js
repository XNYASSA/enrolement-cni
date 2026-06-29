const nodemailer = require('nodemailer');

let transporteurPromesse = null;

async function obtenirTransporteur() {
  if (transporteurPromesse) return transporteurPromesse;

  transporteurPromesse = (async () => {
    // Si un SMTP réel est configuré dans .env, on l'utilise.
    if (process.env.SMTP_HOST && process.env.SMTP_USER) {
      return nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT) || 587,
        secure: Number(process.env.SMTP_PORT) === 465,
        auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
      });
    }
    // Sinon : compte de test Ethereal (mode démo).
    const compte = await nodemailer.createTestAccount();
    console.log("✉️  Mode démo e-mail (Ethereal) : un lien d'aperçu s'affichera à chaque envoi.");
    return nodemailer.createTransport({
      host: 'smtp.ethereal.email',
      port: 587,
      secure: false,
      auth: { user: compte.user, pass: compte.pass },
    });
  })();

  return transporteurPromesse;
}

async function envoyerEmail({ to, sujet, html }) {
  if (!to) return;
  try {
    const transporteur = await obtenirTransporteur();
    const info = await transporteur.sendMail({
      from: process.env.MAIL_FROM || '"Enrôlement CNI" <no-reply@cni.cm>',
      to,
      subject: sujet,
      html,
    });
   const apercu = nodemailer.getTestMessageUrl(info);
    if (apercu) {
      console.log('✉️  Aperçu e-mail :', apercu);
    } else {
      console.log('✉️  E-mail envoyé à', to);
    }
  } catch (err) {
    // Un échec d'e-mail ne doit jamais bloquer le traitement.
    console.error('Échec envoi e-mail :', err.message);
  }
}

module.exports = { envoyerEmail };