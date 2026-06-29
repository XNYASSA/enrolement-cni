// Envoi de SMS. En production : via Twilio (ou un agrégateur local).
// Sans identifiants Twilio dans .env : mode démo (le SMS s'affiche dans la console).

async function envoyerSms({ to, message }) {
  if (!to) return;

  // Numéro au format international (on suppose le Cameroun si l'indicatif manque)
  const numero = String(to).startsWith('+') ? String(to) : '+237' + String(to).replace(/\D/g, '');

  // On retire les accents : les SMS gèrent mal les caractères accentués (é, è, à, ç…)
  const texte = String(message).normalize('NFD').replace(/[\u0300-\u036f]/g, '');

  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  const from = process.env.TWILIO_FROM;

  // Mode démo : pas d'identifiants -> on logue simplement le SMS.
  if (!sid || !token || !from) {
    console.log(`📱 SMS (démo) à ${numero} : ${texte}`);
    return;
  }

  try {
    const url = `https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`;
    const corps = new URLSearchParams({ To: numero, From: from, Body: texte });
    const reponse = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: 'Basic ' + Buffer.from(`${sid}:${token}`).toString('base64'),
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: corps.toString(),
    });
    if (!reponse.ok) {
      console.error('Échec envoi SMS :', reponse.status, await reponse.text());
    } else {
      console.log(`📱 SMS envoyé à ${numero}`);
    }
  } catch (err) {
    console.error('Échec envoi SMS :', err.message);
  }
}

module.exports = { envoyerSms };