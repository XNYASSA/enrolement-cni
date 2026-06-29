import { useState, useEffect } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api from '../services/api';
import './AdminUtilisateurs.css';

function AdminUtilisateurs() {
  const naviguer = useNavigate();
  const { t } = useTranslation();
  const admin = JSON.parse(localStorage.getItem('admin') || 'null');

  const [utilisateurs, setUtilisateurs] = useState([]);
  const [charge, setCharge] = useState(false);

  useEffect(() => {
    const charger = async () => {
      try {
        const rep = await api.get('/admin/utilisateurs');
        setUtilisateurs(rep.data.utilisateurs);
      } catch (err) {
        // ignore
      } finally {
        setCharge(true);
      }
    };
    charger();
  }, []);

  if (!admin) {
    return <Navigate to="/admin/connexion" replace />;
  }

  const formaterDate = (d) => (d ? new Date(d).toLocaleDateString('fr-FR') : '—');

  return (
    <div className="adu">
      <header className="adu-entete">
        <strong>🛡️ {t('au_entete')}</strong>
        <button className="adu-retour" onClick={() => naviguer('/admin')}>{t('ado_retour_tdb')}</button>
      </header>

      <main className="adu-contenu">
        <h1>{t('au_h1')} ({utilisateurs.length})</h1>

        {!charge ? (
          <p>{t('chargement')}</p>
        ) : utilisateurs.length === 0 ? (
          <p>{t('au_vide')}</p>
        ) : (
          <table className="adu-table">
            <thead>
              <tr>
                <th>{t('au_th_nom')}</th>
                <th>{t('au_th_prenom')}</th>
                <th>{t('au_th_email')}</th>
                <th>{t('au_th_telephone')}</th>
                <th>{t('au_th_inscrit')}</th>
              </tr>
            </thead>
            <tbody>
              {utilisateurs.map((u) => (
                <tr key={u.ID}>
                  <td>{u.NOM}</td>
                  <td>{u.PRENOM}</td>
                  <td>{u.EMAIL}</td>
                  <td>{u.TELEPHONE || '—'}</td>
                  <td>{formaterDate(u.DATE_CREATION)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </main>
    </div>
  );
}

export default AdminUtilisateurs;