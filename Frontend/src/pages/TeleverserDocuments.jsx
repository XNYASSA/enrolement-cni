import { useState, useEffect } from 'react';
import { useParams, useNavigate, Navigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api from '../services/api';
import './TeleverserDocuments.css';

const TYPES = [
  { valeur: 'acte_naissance', cle: 'doc_acte_naissance' },
  { valeur: 'photo_identite', cle: 'doc_photo_identite' },
  { valeur: 'justificatif_residence', cle: 'doc_justificatif_residence' },
  { valeur: 'certificat_nationalite', cle: 'doc_certificat_nationalite' },
  { valeur: 'autre', cle: 'doc_autre' },
];
const LABELS = {
  acte_naissance: 'doc_acte_naissance',
  photo_identite: 'doc_photo_identite',
  justificatif_residence: 'doc_justificatif_residence',
  certificat_nationalite: 'doc_certificat_nationalite',
  autre: 'doc_autre',
  photo_faciale: 'doc_photo_faciale',
  video_verification: 'doc_video_verification',
};

function TeleverserDocuments() {
  const { id } = useParams();
  const naviguer = useNavigate();
  const { t } = useTranslation();
  const utilisateur = JSON.parse(localStorage.getItem('utilisateur') || 'null');

  const [dossier, setDossier] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [typeDocument, setTypeDocument] = useState('acte_naissance');
  const [fichier, setFichier] = useState(null);
  const [erreur, setErreur] = useState(null);
  const [message, setMessage] = useState(null);
  const [enCours, setEnCours] = useState(false);

  const charger = async () => {
    try {
      const rep = await api.get(`/dossiers/${id}`);
      setDossier(rep.data.dossier);
      setDocuments(rep.data.documents);
    } catch (err) {
      setErreur(err.response?.data?.erreur || t('td_err_charge'));
    }
  };

  useEffect(() => { charger(); }, [id]);

  if (!utilisateur) {
    return <Navigate to="/connexion" replace />;
  }

  const rejete = dossier && dossier.STATUT === 'rejete';
  const modifiable = dossier && (dossier.STATUT === 'en_attente' || dossier.STATUT === 'rejete');

  const televerser = async (e) => {
    e.preventDefault();
    setErreur(null);
    setMessage(null);
    if (!fichier) { setErreur(t('td_err_fichier')); return; }
    setEnCours(true);
    try {
      const fd = new FormData();
      fd.append('typeDocument', typeDocument);
      fd.append('fichier', fichier);
      await api.post(`/dossiers/${id}/documents`, fd);
      e.target.reset();
      setFichier(null);
      await charger();
    } catch (err) {
      setErreur(err.response?.data?.erreur || t('td_err_upload'));
    } finally {
      setEnCours(false);
    }
  };

  const supprimer = async (docId) => {
    setErreur(null);
    setMessage(null);
    try {
      await api.delete(`/documents/${docId}`);
      await charger();
    } catch (err) {
      setErreur(err.response?.data?.erreur || t('td_err_suppr'));
    }
  };

  const renvoyer = async () => {
    setErreur(null);
    setMessage(null);
    try {
      await api.post(`/dossiers/${id}/resoumettre`);
      setMessage(t('td_renvoye_ok'));
      await charger();
    } catch (err) {
      setErreur(err.response?.data?.erreur || t('td_err_renvoyer'));
    }
  };

  const libelle = (v) => (LABELS[v] ? t(LABELS[v]) : v);

  return (
    <div className="td">
      <header className="td-entete">
        <strong>🛡️ {t('td_titre_entete')}</strong>
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <button className="td-retour" onClick={() => naviguer(`/dossier/${id}/biometrie`)}>{t('td_biometrie')}</button>
          <button className="td-retour" onClick={() => naviguer(`/dossier/${id}/paiement`)}>{t('td_paiement')}</button>
          <button className="td-retour" onClick={() => naviguer(`/dossier/${id}/recepisse`)}>{t('td_recepisse')}</button>
          <button className="td-retour" onClick={() => naviguer('/tableau-de-bord')}>{t('tableau_de_bord')}</button>
        </div>
      </header>

      <main className="td-contenu">
        <h1>{t('td_h1')}</h1>
        {dossier && <p className="td-numero">{t('td_dossier')} {dossier.NUMERO_DOSSIER} — {t('td_statut')} {t('statut_' + dossier.STATUT)}</p>}
        <p className="td-soustitre">{t('td_soustitre')}</p>

        {rejete && (
          <div className="td-rejet">
            <h2>{t('td_rejet_titre')}</h2>
            {dossier.OBSERVATIONS_ADMIN
              ? <p>{t('td_motif')} « {dossier.OBSERVATIONS_ADMIN} »</p>
              : <p>{t('td_aucun_motif')}</p>}
            <p>{t('td_rejet_instruction')}</p>
            <button className="td-renvoyer" onClick={renvoyer}>{t('td_renvoyer')}</button>
          </div>
        )}

        {message && <div className="alerte succes">{message}</div>}
        {erreur && <div className="alerte erreur">{erreur}</div>}

        {modifiable ? (
          <form className="td-form" onSubmit={televerser}>
            <select value={typeDocument} onChange={(e) => setTypeDocument(e.target.value)}>
              {TYPES.map((typ) => <option key={typ.valeur} value={typ.valeur}>{t(typ.cle)}</option>)}
            </select>
            <input type="file" onChange={(e) => setFichier(e.target.files[0])} accept=".pdf,.jpg,.jpeg,.png" />
            <button type="submit" disabled={enCours}>{enCours ? t('td_envoi') : t('td_televerser')}</button>
          </form>
        ) : (
          <p className="td-verrou">{t('td_verrou')}</p>
        )}

        <h2>{t('td_pieces_ajoutees')}</h2>
        {documents.length === 0 ? (
          <p className="td-vide">{t('td_aucune_piece')}</p>
        ) : (
          <ul className="td-liste">
            {documents.map((d) => (
              <li key={d.ID}>
                <span className="td-type">{libelle(d.TYPE_DOCUMENT)}</span>
                <span className="td-nom">{d.NOM_FICHIER}</span>
                {modifiable && (
                  <button className="td-supprimer" onClick={() => supprimer(d.ID)}>{t('td_supprimer')}</button>
                )}
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  );
}

export default TeleverserDocuments;