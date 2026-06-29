import { useState, useEffect } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api from '../services/api';
import './TableauDeBord.css';

const STATUTS = {
  en_attente: { cle: 'statut_en_attente', classe: 'statut-attente' },
  en_verification: { cle: 'statut_en_verification', classe: 'statut-verif' },
  valide: { cle: 'statut_valide', classe: 'statut-valide' },
  rejete: { cle: 'statut_rejete', classe: 'statut-rejete' },
  cni_produite: { cle: 'statut_cni_produite', classe: 'statut-produite' },
};

function TableauDeBord() {
  const naviguer = useNavigate();
  const { t } = useTranslation();
  const utilisateur = JSON.parse(localStorage.getItem('utilisateur') || 'null');

  const [dossiers, setDossiers] = useState([]);
  const [charge, setCharge] = useState(false);

  useEffect(() => {
    const charger = async () => {
      try {
        const rep = await api.get('/dossiers');
        setDossiers(rep.data.dossiers);
      } catch (err) {
        // liste vide
      } finally {
        setCharge(true);
      }
    };
    charger();
  }, []);

  if (!utilisateur) {
    return <Navigate to="/connexion" replace />;
  }

  const seDeconnecter = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('utilisateur');
    naviguer('/');
  };

  const formaterDate = (d) => (d ? new Date(d).toLocaleDateString('fr-FR') : '—');

  return (
    <div className="tdb">
      <header className="tdb-entete">
        <strong>🛡️ {t('tdb_espace')}</strong>
        <button className="tdb-deconnexion" onClick={seDeconnecter}>{t('deconnexion')}</button>
      </header>

      <main className="tdb-contenu">
        <h1>{t('tdb_bonjour')} {utilisateur.prenom} 👋</h1>
        <p>{t('tdb_bienvenue')}</p>

        <div className="tdb-carte">
          <div className="tdb-carte-entete">
            <h2>{t('tdb_mes_demandes')}</h2>
            <button className="tdb-bouton" onClick={() => naviguer('/nouvelle-demande')}>{t('tdb_nouvelle_demande')}</button>
          </div>

          {!charge ? (
            <p className="tdb-info">{t('chargement')}</p>
          ) : dossiers.length === 0 ? (
            <p className="tdb-info">{t('tdb_vide')}</p>
          ) : (
            <ul className="tdb-liste">
              {dossiers.map((d) => {
                const s = STATUTS[d.STATUT] || { cle: null, classe: '' };
                return (
                  <li key={d.ID} className="tdb-dossier">
                    <div>
                      <div className="tdb-numero">{d.NUMERO_DOSSIER}</div>
                      <div className="tdb-date">{t('tdb_soumis_le')} {formaterDate(d.DATE_SOUMISSION)}</div>
                      {d.OBSERVATIONS_ADMIN && <div className="tdb-obs">{t('tdb_note')} {d.OBSERVATIONS_ADMIN}</div>}
                    </div>
                    <div className="tdb-droite">
                      <span className={`tdb-statut ${s.classe}`}>{s.cle ? t(s.cle) : d.STATUT}</span>
                      <button className="tdb-lien" onClick={() => naviguer(`/dossier/${d.ID}/documents`)}>{t('tdb_voir_pieces')}</button>
                      <button className="tdb-lien" onClick={() => naviguer(`/dossier/${d.ID}/suivi`)}>{t('tdb_suivi')}</button>
                      {(d.STATUT === 'valide' || d.STATUT === 'cni_produite') && (
                        <button className="tdb-recepisse" onClick={() => naviguer(`/dossier/${d.ID}/recepisse`)}>{t('tdb_recepisse')}</button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </main>
    </div>
  );
}

export default TableauDeBord;