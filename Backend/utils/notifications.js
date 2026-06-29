const { envoyerEmail } = require('./mailer');
const { envoyerSms } = require('./sms');

const LABELS = {
  en_attente: 'En attente',
  en_verification: 'En vérification',
  valide: 'Validé',
  rejete: 'Rejeté',
  cni_produite: 'CNI produite',
};

// Notifie le citoyen (e-mail + SMS) d'un changement de statut.
function notifierStatut(d, statut, observations) {
  if (!d) return;
  let sujet, corps, sms;

  if (statut === 'rejete') {
    sujet = `Demande de CNI rejetée — ${d.NUMERO_DOSSIER}`;
    corps = `Votre demande ${d.NUMERO_DOSSIER} a été rejetée. Motif : ${observations || 'non précisé'}. Connectez-vous pour corriger et renvoyer votre demande.`;
    sms = `CNI ${d.NUMERO_DOSSIER} : demande REJETEE. Motif : ${observations || 'non precise'}. Connectez-vous pour corriger.`;
  } else if (statut === 'valide') {
    sujet = `Demande de CNI validée — ${d.NUMERO_DOSSIER}`;
    corps = `Bonne nouvelle : votre demande ${d.NUMERO_DOSSIER} a été validée. Votre récépissé est disponible dans votre espace personnel.`;
    sms = `CNI ${d.NUMERO_DOSSIER} : demande VALIDEE. Votre recepisse est disponible dans votre espace.`;
  } else if (statut === 'cni_produite') {
    sujet = `CNI produite — ${d.NUMERO_DOSSIER}`;
    corps = `Votre Carte Nationale d'Identité (dossier ${d.NUMERO_DOSSIER}) a été produite. Présentez votre récépissé au lieu de retrait.`;
    sms = `CNI ${d.NUMERO_DOSSIER} : votre carte est PRODUITE. Presentez votre recepisse au retrait.`;
  } else {
    return;
  }

  if (d.EMAIL) {
    envoyerEmail({
      to: d.EMAIL,
      sujet,
      html: `<p>Bonjour ${d.PRENOM} ${d.NOM},</p><p>${corps}</p><p>— Plateforme d'enrôlement CNI</p>`,
    });
  }
  if (d.TELEPHONE) {
    envoyerSms({ to: d.TELEPHONE, message: sms });
  }
}

// Notification libre (bouton « Notifier ») : statut actuel + message éventuel.
function notifierMessage(d, message) {
  if (!d) return;
  const statutLisible = LABELS[d.STATUT] || d.STATUT;
  if (d.EMAIL) {
    envoyerEmail({
      to: d.EMAIL,
      sujet: `Suivi de votre demande de CNI — ${d.NUMERO_DOSSIER}`,
      html: `<p>Bonjour ${d.PRENOM} ${d.NOM},</p>
             <p>Statut actuel de votre demande <b>${d.NUMERO_DOSSIER}</b> : <b>${statutLisible}</b></p>
             ${message ? `<p>Message de l'administration : ${message}</p>` : ''}
             <p>— Plateforme d'enrôlement CNI</p>`,
    });
  }
  if (d.TELEPHONE) {
    envoyerSms({ to: d.TELEPHONE, message: `CNI ${d.NUMERO_DOSSIER} : statut ${statutLisible}.${message ? ' ' + message : ''}` });
  }
}

module.exports = { notifierStatut, notifierMessage };