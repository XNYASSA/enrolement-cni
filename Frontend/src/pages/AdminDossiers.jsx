import { useState, useEffect } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api from '../services/api';
import './AdminDossiers.css';

const CLASSES = {
  en_attente: 'b-attente', en_verification: 'b-verif', valide: 'b-valide', rejete: 'b-rejete', cni_produite: 'b-produite',
};

function AdminDossiers() {
  const naviguer = useNavigate();
  const { t } = useTranslation();
  const admin = JSON.parse(localStorage.getItem('admin') || 'null');

  const [dossiers, setDossiers] = useState([]);
  const [statut, setStatut] = useState('');
  const [recherche, setRecherche] = useState('');
  const [charge, setCharge] = useState(false);

  const charger = async () => {
    setCharge(false);
    try {
      const params = {};
      if (statut) params.statut = statut;
      if (recherche) params.recherche = recherche;
      const rep = await api.get('/admin/dossiers', { params });
      setDossiers(rep.data.dossiers);
    } catch (err) {
      // ignore
    } finally {
      setCharge(true);
    }
  };

  useEffect(() => { charger(); }, [statut]);

  if (!admin) {
    return <Navigate to="/admin/connexion" replace />;
  }

  const formaterDate = (d) => (d ? new Date(d).toLocaleDateString('fr-FR') : '—');
  const rechercher = (e) => { e.preventDefault(); charger(); };

  return (
    <div className="adm">
      <header className="adm-entete">
        <strong>🛡️ {t('ado_entete')}</strong>
        <button className="adm-deconnexion" onClick={() => naviguer('/admin')}>{t('ado_retour_tdb')}</button>
      </header>

      <main className="adm-contenu">
        <h1>{t('ado_h1')}</h1>

        <form className="adm-filtres" onSubmit={rechercher}>
          <input type="text" placeholder={t('ado_recherche_ph')} value={recherche} onChange={(e) => setRecherche(e.target.value)} />
          <select value={statut} onChange={(e) => setStatut(e.target.value)}>
            <option value="">{t('ado_tous_statuts')}</option>
            <option value="en_attente">{t('statut_en_attente')}</option>
            <option value="en_verification">{t('statut_en_verification')}</option>
            <option value="valide">{t('statut_valide')}</option>
            <option value="rejete">{t('statut_rejete')}</option>
          </select>
          <button type="submit">{t('ado_rechercher')}</button>
        </form>

        {!charge ? (
          <p>{t('chargement')}</p>
        ) : dossiers.length === 0 ? (
          <p>{t('ado_vide')}</p>
        ) : (
          <table className="adm-table">
            <thead>
              <tr>
                <th>{t('ado_th_numero')}</th>
                <th>{t('ado_th_citoyen')}</th>
                <th>{t('ado_th_soumis')}</th>
                <th>{t('ado_th_statut')}</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {dossiers.map((d) => (
                <tr key={d.ID}>
                  <td>{d.NUMERO_DOSSIER}</td>
                  <td>{d.PRENOM} {d.NOM}<div className="adm-email">{d.EMAIL}</div></td>
                  <td>{formaterDate(d.DATE_SOUMISSION)}</td>
                  <td><span className={`badge ${CLASSES[d.STATUT] || ''}`}>{t('statut_' + d.STATUT)}</span></td>
                  <td>
                    <button className="adm-details" onClick={() => naviguer(`/admin/dossiers/${d.ID}`)}>{t('ado_details')}</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </main>
    </div>
  );
}

export default AdminDossiers;