import { useState, useEffect } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api from '../services/api';

const LABELS = {
  en_attente: 'suivi_en_attente',
  en_verification: 'suivi_en_verification',
  valide: 'suivi_valide',
  rejete: 'suivi_rejete',
  cni_produite: 'suivi_cni_produite',
};

function Suivi() {
  const { id } = useParams();
  const naviguer = useNavigate();
  const { t } = useTranslation();
  const utilisateur = JSON.parse(localStorage.getItem('utilisateur') || 'null');

  const [evenements, setEvenements] = useState([]);
  const [erreur, setErreur] = useState('');
  const [charge, setCharge] = useState(false);

  useEffect(() => {
    const charger = async () => {
      try {
        const rep = await api.get(`/dossiers/${id}/historique`);
        const liste = [];
        if (rep.data.dateSoumission) {
          liste.push({ titre: t('suivi_soumise'), date: rep.data.dateSoumission, details: null });
        }
        (rep.data.historique || []).forEach((h) => {
          liste.push({ titre: LABELS[h.ACTION] ? t(LABELS[h.ACTION]) : h.ACTION, date: h.DATE_ACTION, details: h.DETAILS });
        });
        setEvenements(liste);
      } catch (err) {
        setErreur(err.response?.data?.erreur || t('suivi_err'));
      } finally {
        setCharge(true);
      }
    };
    charger();
  }, [id, t]);

  if (!utilisateur) return <Navigate to="/connexion" replace />;

  const formater = (d) => (d ? new Date(d).toLocaleString('fr-FR') : '—');

  return (
    <div style={{ minHeight: '100vh', background: '#f3f4f6' }}>
      <header style={enteteStyle}>
        <strong>🛡️ {t('suivi_titre')}</strong>
        <button style={btnStyle} onClick={() => naviguer('/tableau-de-bord')}>{t('tableau_de_bord')}</button>
      </header>
      <main style={{ maxWidth: 640, margin: '0 auto', padding: '32px 16px' }}>
        {!charge && <p>{t('chargement')}</p>}
        {erreur && <p style={{ color: '#991b1b' }}>{erreur}</p>}
        {charge && !erreur && evenements.length === 0 && <p>{t('suivi_vide')}</p>}
        <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
          {evenements.map((e, i) => (
            <li key={i} style={{ display: 'flex', gap: 14, paddingBottom: 22 }}>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                <div style={{ width: 14, height: 14, borderRadius: '50%', background: '#0a7d43', flexShrink: 0 }} />
                {i < evenements.length - 1 && <div style={{ width: 2, flex: 1, background: '#cbd5e1', marginTop: 2 }} />}
              </div>
              <div style={{ background: '#fff', borderRadius: 10, padding: '12px 16px', flex: 1, boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}>
                <div style={{ fontWeight: 700, color: '#064e2b' }}>{e.titre}</div>
                <div style={{ color: '#6b7280', fontSize: 13, marginTop: 2 }}>{formater(e.date)}</div>
                {e.details && <div style={{ color: '#374151', fontSize: 14, marginTop: 6 }}>« {e.details} »</div>}
              </div>
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}

const enteteStyle = { background: 'linear-gradient(135deg, #064e2b, #0a7d43)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 32px' };
const btnStyle = { background: 'rgba(255,255,255,0.15)', color: '#fff', border: '1px solid rgba(255,255,255,0.3)', padding: '8px 16px', borderRadius: 8, cursor: 'pointer', fontSize: 14 };

export default Suivi;