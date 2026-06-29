import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api from '../services/api';
import './Inscription.css';

function Inscription() {
  const naviguer = useNavigate();
  const { t } = useTranslation();

  const [form, setForm] = useState({
    nom: '', prenom: '', dateNaissance: '', sexe: '',
    email: '', telephone: '', motDePasse: '',
  });
  const [erreur, setErreur] = useState(null);
  const [enCours, setEnCours] = useState(false);

  const changer = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const soumettre = async (e) => {
    e.preventDefault();
    setErreur(null);
    setEnCours(true);
    try {
      await api.post('/auth/inscription', form);
      const rep = await api.post('/auth/connexion', { email: form.email, motDePasse: form.motDePasse });
      localStorage.setItem('token', rep.data.token);
      localStorage.setItem('utilisateur', JSON.stringify(rep.data.utilisateur));
      naviguer('/nouvelle-demande');
    } catch (err) {
      setErreur(err.response?.data?.erreur || 'Une erreur est survenue.');
    } finally {
      setEnCours(false);
    }
  };

  return (
    <div className="page-form">
      <form className="carte-form" onSubmit={soumettre}>
        <h1>{t('ins_titre')}</h1>
        <p className="sous-titre">{t('ins_sous_titre')}</p>

        {erreur && <div className="alerte erreur">{erreur}</div>}

        <div className="ligne">
          <label>{t('champ_nom')}<input name="nom" value={form.nom} onChange={changer} required /></label>
          <label>{t('champ_prenom')}<input name="prenom" value={form.prenom} onChange={changer} required /></label>
        </div>

        <div className="ligne">
          <label>{t('champ_date_naissance')}<input type="date" name="dateNaissance" value={form.dateNaissance} onChange={changer} required /></label>
          <label>{t('champ_sexe')}
            <select name="sexe" value={form.sexe} onChange={changer} required>
              <option value="">{t('choisir')}</option>
              <option value="M">{t('sexe_m')}</option>
              <option value="F">{t('sexe_f')}</option>
            </select>
          </label>
        </div>

        <div className="ligne">
          <label>{t('champ_email')}<input type="email" name="email" value={form.email} onChange={changer} required /></label>
          <label>{t('champ_telephone')}<input name="telephone" value={form.telephone} onChange={changer} /></label>
        </div>

        <label>{t('champ_mdp')}<input type="password" name="motDePasse" value={form.motDePasse} onChange={changer} required /></label>

        <button type="submit" disabled={enCours}>
          {enCours ? t('ins_creation') : t('ins_bouton')}
        </button>
      </form>
    </div>
  );
}

export default Inscription;