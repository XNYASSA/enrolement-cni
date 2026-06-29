import { useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api from '../services/api';

function ReinitialiserMotDePasse() {
  const [params] = useSearchParams();
  const naviguer = useNavigate();
  const { t } = useTranslation();
  const [motDePasse, setMotDePasse] = useState('');
  const [confirme, setConfirme] = useState('');
  const [message, setMessage] = useState('');
  const [erreur, setErreur] = useState('');
  const [enCours, setEnCours] = useState(false);

  const valider = async (e) => {
    e.preventDefault();
    setMessage(''); setErreur('');
    if (motDePasse !== confirme) { setErreur(t('rmdp_non_correspond')); return; }
    const token = params.get('token');
    if (!token) { setErreur(t('rmdp_lien_invalide')); return; }
    setEnCours(true);
    try {
      const rep = await api.post('/auth/reinitialiser-mot-de-passe', { token, motDePasse });
      setMessage(rep.data.message);
    } catch (err) {
      setErreur(err.response?.data?.erreur || 'Une erreur est survenue.');
    } finally {
      setEnCours(false);
    }
  };

  return (
    <div style={boite}>
      <form onSubmit={valider} style={carte}>
        <h1 style={{ color: '#064e2b', fontSize: 22, marginBottom: 16 }}>{t('rmdp_titre')}</h1>
        {message && <div style={succes}>{message}</div>}
        {erreur && <div style={alerte}>{erreur}</div>}
        {!message && (
          <>
            <input type="password" placeholder={t('rmdp_ph1')} value={motDePasse} onChange={(e) => setMotDePasse(e.target.value)} required style={champ} />
            <input type="password" placeholder={t('rmdp_ph2')} value={confirme} onChange={(e) => setConfirme(e.target.value)} required style={champ} />
            <button type="submit" disabled={enCours} style={bouton}>{enCours ? t('rmdp_validation') : t('rmdp_bouton')}</button>
          </>
        )}
        <button type="button" onClick={() => naviguer('/connexion')} style={lienRetour}>{t('aller_connexion')}</button>
      </form>
    </div>
  );
}

const boite = { minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f3f4f6' };
const carte = { background: '#fff', padding: 36, borderRadius: 16, width: '100%', maxWidth: 420, boxShadow: '0 12px 40px rgba(0,0,0,0.1)' };
const champ = { width: '100%', padding: 12, border: '1px solid #d1d5db', borderRadius: 8, fontSize: 15, marginBottom: 14, boxSizing: 'border-box' };
const bouton = { width: '100%', background: '#0a7d43', color: '#fff', border: 'none', padding: 13, borderRadius: 8, fontWeight: 700, fontSize: 15, cursor: 'pointer' };
const lienRetour = { width: '100%', background: 'none', border: 'none', color: '#0a7d43', marginTop: 14, cursor: 'pointer', fontSize: 14 };
const succes = { background: '#dcfce7', color: '#166534', padding: 12, borderRadius: 8, fontSize: 14, marginBottom: 14 };
const alerte = { background: '#fee2e2', color: '#991b1b', padding: 12, borderRadius: 8, fontSize: 14, marginBottom: 14 };

export default ReinitialiserMotDePasse;