import { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api from '../services/api';

function VerifierEmail() {
  const [params] = useSearchParams();
  const naviguer = useNavigate();
  const { t } = useTranslation();
  const [etat, setEtat] = useState('en_cours');
  const [message, setMessage] = useState('');

  useEffect(() => {
    const token = params.get('token');
    if (!token) { setEtat('erreur'); setMessage(t('ve_lien_invalide')); return; }
    api.post('/auth/verifier-email', { token })
      .then((rep) => { setEtat('ok'); setMessage(rep.data.message); })
      .catch((err) => { setEtat('erreur'); setMessage(err.response?.data?.erreur || t('ve_impossible')); });
  }, [params, t]);

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f3f4f6' }}>
      <div style={{ background: '#fff', padding: 40, borderRadius: 16, maxWidth: 440, textAlign: 'center', boxShadow: '0 12px 40px rgba(0,0,0,0.1)' }}>
        {etat === 'en_cours' && <p>{t('ve_en_cours')}</p>}
        {etat === 'ok' && (
          <>
            <div style={{ fontSize: 44, marginBottom: 10 }}>✅</div>
            <h1 style={{ color: '#064e2b', fontSize: 22, marginBottom: 10 }}>{t('ve_ok_titre')}</h1>
            <p style={{ color: '#374151', marginBottom: 20 }}>{message}</p>
            <button onClick={() => naviguer('/connexion')} style={{ background: '#0a7d43', color: '#fff', border: 'none', padding: '12px 22px', borderRadius: 8, fontWeight: 700, cursor: 'pointer' }}>{t('se_connecter')}</button>
          </>
        )}
        {etat === 'erreur' && (
          <>
            <div style={{ fontSize: 44, marginBottom: 10 }}>⚠️</div>
            <h1 style={{ color: '#9a3412', fontSize: 22, marginBottom: 10 }}>{t('ve_erreur_titre')}</h1>
            <p style={{ color: '#374151' }}>{message}</p>
          </>
        )}
      </div>
    </div>
  );
}

export default VerifierEmail;