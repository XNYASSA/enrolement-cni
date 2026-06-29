import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api from '../services/api';
import './Inscription.css';

function Connexion() {
  const [email, setEmail] = useState('');
  const [motDePasse, setMotDePasse] = useState('');
  const [erreur, setErreur] = useState(null);
  const [enCours, setEnCours] = useState(false);
  const naviguer = useNavigate();
  const { t } = useTranslation();

  const soumettre = async (e) => {
    e.preventDefault();
    setErreur(null);
    setEnCours(true);
    try {
      const rep = await api.post('/auth/connexion', { email, motDePasse });
      localStorage.setItem('token', rep.data.token);
      localStorage.setItem('utilisateur', JSON.stringify(rep.data.utilisateur));
      naviguer('/tableau-de-bord');
    } catch (err) {
      setErreur(err.response?.data?.erreur || 'Une erreur est survenue.');
    } finally {
      setEnCours(false);
    }
  };

  return (
    <div className="page-form">
      <form className="carte-form" onSubmit={soumettre}>
        <h1>{t('co_titre')}</h1>
        <p className="sous-titre">{t('co_sous_titre')}</p>

        {erreur && <div className="alerte erreur">{erreur}</div>}

        <label>{t('champ_email')}
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>

        <label>{t('champ_mdp')}
          <input type="password" value={motDePasse} onChange={(e) => setMotDePasse(e.target.value)} required />
        </label>

        <button type="submit" disabled={enCours}>
          {enCours ? t('co_bouton_chargement') : t('co_bouton')}
        </button>

        <p style={{ textAlign: 'center', marginTop: 14 }}>
          <span onClick={() => naviguer('/mot-de-passe-oublie')} style={{ color: '#0a7d43', cursor: 'pointer', fontSize: 14 }}>
            {t('mdp_oublie')}
          </span>
        </p>
      </form>
    </div>
  );
}

export default Connexion;