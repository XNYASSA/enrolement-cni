import { useState, useEffect } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api from '../services/api';
import './AdminDossierDetail.css';

const CLASSES = {
  en_attente: 'b-attente', en_verification: 'b-verif', valide: 'b-valide', rejete: 'b-rejete', cni_produite: 'b-produite',
};

function AdminDossierDetail() {
  const { id } = useParams();
  const naviguer = useNavigate();
  const { t } = useTranslation();
  const admin = JSON.parse(localStorage.getItem('admin') || 'null');

  const [dossier, setDossier] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [observations, setObservations] = useState('');
  const [erreur, setErreur] = useState(null);
  const [message, setMessage] = useState(null);
  const [charge, setCharge] = useState(false);

  const charger = async () => {
    try {
      const rep = await api.get(`/admin/dossiers/${id}`);
      setDossier(rep.data.dossier);
      setDocuments(rep.data.documents);
      setObservations(rep.data.dossier.OBSERVATIONS_ADMIN || '');
    } catch (err) {
      setErreur(err.response?.data?.erreur || t('add_err_charge'));
    } finally {
      setCharge(true);
    }
  };

  useEffect(() => { charger(); }, [id]);

  if (!admin) {
    return <Navigate to="/admin/connexion" replace />;
  }

  const formaterDate = (d) => (d ? new Date(d).toLocaleDateString('fr-FR') : '—');

  const changerStatut = async (statut) => {
    setErreur(null);
    setMessage(null);
    try {
      await api.put(`/admin/dossiers/${id}/statut`, { statut, observations });
      setMessage(`${t('add_maj')} ${t('statut_' + statut)}. ${t('add_maj_suffixe')}`);
      await charger();
    } catch (err) {
      setErreur(err.response?.data?.erreur || t('add_err_maj'));
    }
  };

  const notifier = async () => {
    setErreur(null);
    setMessage(null);
    try {
      const rep = await api.post(`/admin/dossiers/${id}/notifier`, { message: observations });
      setMessage(rep.data.message || t('add_notif_ok'));
    } catch (err) {
      setErreur(err.response?.data?.erreur || t('add_err_notif'));
    }
  };

  const telecharger = async (docId, nomFichier) => {
    try {
      const rep = await api.get(`/admin/documents/${docId}/telecharger`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([rep.data]));
      const lien = document.createElement('a');
      lien.href = url;
      lien.setAttribute('download', nomFichier);
      document.body.appendChild(lien);
      lien.click();
      lien.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setErreur(t('add_err_dl'));
    }
  };

  if (!charge) return <div className="add"><p style={{ padding: 40 }}>{t('chargement')}</p></div>;
  if (!dossier) return <div className="add"><p style={{ padding: 40 }}>{erreur || t('add_introuvable')}</p></div>;

  return (
    <div className="add">
      <header className="add-entete">
        <strong>🛡️ {t('add_entete')}</strong>
        <button className="add-retour" onClick={() => naviguer('/admin/dossiers')}>{t('add_retour')}</button>
      </header>

      <main className="add-contenu">
        <div className="add-titre">
          <h1>{dossier.NUMERO_DOSSIER}</h1>
          <span className={`badge ${CLASSES[dossier.STATUT] || ''}`}>{t('statut_' + dossier.STATUT)}</span>
        </div>

        <div className="add-grille">
          <section className="add-bloc">
            <h2>{t('add_identite')}</h2>
            <p><b>{t('add_nom')}</b> {dossier.NOM} {dossier.PRENOM}</p>
            <p><b>{t('add_sexe')}</b> {dossier.SEXE === 'M' ? t('sexe_m') : dossier.SEXE === 'F' ? t('sexe_f') : '—'}</p>
            <p><b>{t('add_date_naissance')}</b> {formaterDate(dossier.DATE_NAISSANCE)}</p>
            <p><b>{t('add_lieu_naissance')}</b> {dossier.LIEU_NAISSANCE || '—'}</p>
            <p><b>{t('add_nationalite')}</b> {dossier.NATIONALITE || '—'}</p>
            <p><b>{t('add_email')}</b> {dossier.EMAIL}</p>
            <p><b>{t('add_telephone')}</b> {dossier.TELEPHONE || '—'}</p>
          </section>

          <section className="add-bloc">
            <h2>{t('add_etat_civil')}</h2>
            <p><b>{t('add_profession')}</b> {dossier.PROFESSION || '—'}</p>
            <p><b>{t('add_taille')}</b> {dossier.TAILLE ? dossier.TAILLE + ' cm' : '—'}</p>
            <p><b>{t('add_adresse')}</b> {dossier.ADRESSE || '—'}</p>
            <p><b>{t('add_situation')}</b> {dossier.SITUATION_MATRIMONIALE ? t('fe_' + dossier.SITUATION_MATRIMONIALE) : '—'}</p>
            <p><b>{t('add_nom_pere')}</b> {dossier.NOM_PERE || '—'}</p>
            <p><b>{t('add_nom_mere')}</b> {dossier.NOM_MERE || '—'}</p>
          </section>
        </div>

        <section className="add-bloc">
          <h2>{t('add_pieces')} ({documents.length})</h2>
          {documents.length === 0 ? (
            <p>{t('add_aucune_piece')}</p>
          ) : (
            <ul className="add-docs">
              {documents.map((d) => (
                <li key={d.ID}>
                  <span className="add-doc-type">{t('doc_' + d.TYPE_DOCUMENT)}</span>
                  <span className="add-doc-nom">{d.NOM_FICHIER}</span>
                  <button className="add-dl" onClick={() => telecharger(d.ID, d.NOM_FICHIER)}>{t('add_telecharger')}</button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="add-bloc">
          <h2>{t('add_decision')}</h2>
          <textarea
            placeholder={t('add_obs_ph')}
            value={observations}
            onChange={(e) => setObservations(e.target.value)}
            rows={3}
          />
          <div className="add-actions">
            <button className="btn-verif" onClick={() => changerStatut('en_verification')}>{t('add_btn_verif')}</button>
            <button className="btn-valider" onClick={() => changerStatut('valide')}>{t('add_btn_valider')}</button>
            <button className="btn-rejeter" onClick={() => changerStatut('rejete')}>{t('add_btn_rejeter')}</button>
            <button className="btn-produite" onClick={() => changerStatut('cni_produite')}>{t('add_btn_produite')}</button>
          </div>

          <button className="btn-notifier" onClick={notifier}>{t('add_btn_notifier')}</button>

          {message && <div className="alerte succes" style={{ marginTop: 16 }}>{message}</div>}
          {erreur && <div className="alerte erreur" style={{ marginTop: 16 }}>{erreur}</div>}
        </section>
      </main>
    </div>
  );
}

export default AdminDossierDetail;