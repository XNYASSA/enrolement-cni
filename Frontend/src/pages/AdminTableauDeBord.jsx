import { useState, useEffect } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api from '../services/api';
import './AdminTableauDeBord.css';

const ACTIONS = {
  valide: 'action_valide', rejete: 'action_rejete',
  en_verification: 'action_en_verification', en_attente: 'action_en_attente',
};

function AdminTableauDeBord() {
  const naviguer = useNavigate();
  const { t } = useTranslation();
  const admin = JSON.parse(localStorage.getItem('admin') || 'null');

  const [stats, setStats] = useState(null);
  const [journal, setJournal] = useState([]);
  const [erreur, setErreur] = useState(null);

  useEffect(() => {
    const charger = async () => {
      try {
        const rep = await api.get('/admin/statistiques');
        setStats(rep.data.stats);
        setJournal(rep.data.journal || []);
      } catch (err) {
        setErreur(err.response?.data?.erreur || 'Erreur de chargement.');
      }
    };
    charger();
  }, []);

  if (!admin) {
    return <Navigate to="/admin/connexion" replace />;
  }

  const seDeconnecter = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('admin');
    naviguer('/admin/connexion');
  };

  const formaterDate = (d) => (d ? new Date(d).toLocaleString('fr-FR') : '—');

  const cartes = stats ? [
    { label: t('atb_utilisateurs'), valeur: stats.totalUtilisateurs, classe: 'c-bleu' },
    { label: t('atb_dossiers'), valeur: stats.totalDossiers, classe: 'c-gris' },
    { label: t('atb_en_attente'), valeur: stats.enAttente, classe: 'c-jaune' },
    { label: t('atb_en_verification'), valeur: stats.enVerification, classe: 'c-bleu' },
    { label: t('atb_valides'), valeur: stats.valides, classe: 'c-vert' },
    { label: t('atb_rejetes'), valeur: stats.rejetes, classe: 'c-rouge' },
  ] : [];

  return (
    <div className="adm">
      <header className="adm-entete">
        <strong>🛡️ {t('atb_entete')}</strong>
        <div className="adm-droite">
          <span className="adm-nom">{admin.nom}</span>
          <button className="adm-deconnexion" onClick={seDeconnecter}>{t('deconnexion')}</button>
        </div>
      </header>

      <main className="adm-contenu">
        <h1>{t('tableau_de_bord')}</h1>
        {erreur && <div className="alerte erreur">{erreur}</div>}

        {!stats ? (
          <p>{t('chargement')}</p>
        ) : (
          <div className="adm-stats">
            {cartes.map((c) => (
              <div key={c.label} className={`adm-stat ${c.classe}`}>
                <div className="adm-valeur">{c.valeur}</div>
                <div className="adm-label">{c.label}</div>
              </div>
            ))}
          </div>
        )}

        <div className="adm-actions">
          <button className="adm-bouton" onClick={() => naviguer('/admin/dossiers')}>{t('atb_voir_dossiers')}</button>
          <button className="adm-bouton" onClick={() => naviguer('/admin/utilisateurs')}>{t('atb_gestion_users')}</button>
        </div>

        <div className="adm-journal">
          <h2>{t('atb_journal')}</h2>
          {journal.length === 0 ? (
            <p className="adm-journal-vide">{t('atb_journal_vide')}</p>
          ) : (
            <ul>
              {journal.map((j) => (
                <li key={j.ID}>
                  <span className="adm-journal-action">{ACTIONS[j.ACTION] ? t(ACTIONS[j.ACTION]) : j.ACTION}</span>
                  <span className="adm-journal-meta">
                    {t('atb_par')} {j.ADMIN_NOM} · {formaterDate(j.DATE_ACTION)}
                    {j.DETAILS ? ` · « ${j.DETAILS} »` : ''}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </main>
    </div>
  );
}

export default AdminTableauDeBord;