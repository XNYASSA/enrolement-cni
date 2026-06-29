import { useState, useEffect } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import Tesseract from 'tesseract.js';
import { useTranslation } from 'react-i18next';
import api from '../services/api';
import './Inscription.css';

function FormulaireEnrolement() {
  const utilisateur = JSON.parse(localStorage.getItem('utilisateur') || 'null');
  const naviguer = useNavigate();
  const { t } = useTranslation();

  const [form, setForm] = useState({
    typeDemande: '', priorite: 'standard',
    lieuNaissance: '', nationalite: '', profession: '', taille: '',
    adresse: '', situationMatrimoniale: '', nomPere: '', nomMere: '',
  });

  const [villes, setVilles] = useState([]);
  const [centres, setCentres] = useState([]);
  const [commissariats, setCommissariats] = useState([]);
  const [villeId, setVilleId] = useState('');
  const [centreId, setCentreId] = useState('');
  const [commissariatId, setCommissariatId] = useState('');

  const [ocrEnCours, setOcrEnCours] = useState(false);
  const [ocrProgression, setOcrProgression] = useState(0);
  const [ocrTexte, setOcrTexte] = useState('');

  const [erreur, setErreur] = useState(null);
  const [enCours, setEnCours] = useState(false);

  useEffect(() => {
    api.get('/lieux/villes').then((r) => setVilles(r.data.villes)).catch(() => {});
  }, []);

  if (!utilisateur) {
    return <Navigate to="/connexion" replace />;
  }

  const changer = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const changerVille = async (e) => {
    const cid = e.target.value;
    setVilleId(cid);
    setCentreId(''); setCommissariatId('');
    setCentres([]); setCommissariats([]);
    if (cid) {
      const r = await api.get(`/lieux/villes/${cid}/centres`);
      setCentres(r.data.centres);
    }
  };

  const changerCentre = async (e) => {
    const cid = e.target.value;
    setCentreId(cid);
    setCommissariatId('');
    setCommissariats([]);
    if (cid) {
      const r = await api.get(`/lieux/centres/${cid}/commissariats`);
      setCommissariats(r.data.commissariats);
    }
  };

  const extraireChamps = (texte) => {
    const txt = texte.replace(/\s+/g, ' ');
    const maj = {};
    const mLieu = txt.match(/à\s+([A-ZÀ-Ÿ][A-Za-zÀ-ÿ\-' ]{2,30})/);
    if (mLieu) maj.lieuNaissance = mLieu[1].trim();
    const mPere = txt.match(/p[èe]re\s*:?\s*([A-ZÀ-Ÿ][A-Za-zÀ-ÿ\-' ]{2,40})/i);
    if (mPere) maj.nomPere = mPere[1].trim();
    const mMere = txt.match(/m[èe]re\s*:?\s*([A-ZÀ-Ÿ][A-Za-zÀ-ÿ\-' ]{2,40})/i);
    if (mMere) maj.nomMere = mMere[1].trim();
    return maj;
  };

  const analyserActe = async (e) => {
    const fichier = e.target.files[0];
    if (!fichier) return;
    setOcrEnCours(true);
    setOcrProgression(0);
    setOcrTexte('');
    try {
      const { data: { text } } = await Tesseract.recognize(fichier, 'fra', {
        logger: (m) => {
          if (m.status === 'recognizing text') setOcrProgression(Math.round(m.progress * 100));
        },
      });
      setOcrTexte(text);
      const champs = extraireChamps(text);
      setForm((f) => ({
        ...f,
        lieuNaissance: champs.lieuNaissance || f.lieuNaissance,
        nomPere: champs.nomPere || f.nomPere,
        nomMere: champs.nomMere || f.nomMere,
      }));
    } catch (err) {
      setOcrTexte(t('fe_ocr_echec'));
    } finally {
      setOcrEnCours(false);
    }
  };

  const soumettre = async (e) => {
    e.preventDefault();
    setErreur(null);
    setEnCours(true);
    try {
      const rep = await api.post('/dossiers', { ...form, commissariatId });
      naviguer(`/dossier/${rep.data.dossier.id}/documents`);
    } catch (err) {
      setErreur(err.response?.data?.erreur || 'Une erreur est survenue.');
    } finally {
      setEnCours(false);
    }
  };

  return (
    <div className="page-form">
      <form className="carte-form" onSubmit={soumettre}>
        <h1>{t('fe_titre')}</h1>
        <p className="sous-titre">{t('fe_soustitre')}</p>

        {erreur && <div className="alerte erreur">{erreur}</div>}

        <div style={{ background: '#f0fdf4', border: '1px solid #86efac', borderRadius: 10, padding: 16, marginBottom: 20 }}>
          <div style={{ fontWeight: 700, color: '#064e2b', marginBottom: 6 }}>{t('fe_ocr_titre')}</div>
          <p style={{ color: '#4b5563', fontSize: 13, marginBottom: 10 }}>{t('fe_ocr_instruction')}</p>
          <input type="file" accept="image/*" onChange={analyserActe} disabled={ocrEnCours} />
          {ocrEnCours && <p style={{ color: '#0a7d43', fontSize: 13, marginTop: 8 }}>{t('fe_ocr_en_cours')} {ocrProgression}%</p>}
          {ocrTexte && !ocrEnCours && (
            <details style={{ marginTop: 10 }}>
              <summary style={{ cursor: 'pointer', fontSize: 13, color: '#6b7280' }}>{t('fe_ocr_voir')}</summary>
              <pre style={{ whiteSpace: 'pre-wrap', fontSize: 12, color: '#374151', background: '#fff', padding: 10, borderRadius: 6, marginTop: 6, maxHeight: 160, overflow: 'auto' }}>{ocrTexte}</pre>
            </details>
          )}
        </div>

        <div className="ligne">
          <label>{t('fe_type_demande')}
            <select name="typeDemande" value={form.typeDemande} onChange={changer} required>
              <option value="">{t('choisir')}</option>
              <option value="nouvelle">{t('fe_type_nouvelle')}</option>
              <option value="perte">{t('fe_type_perte')}</option>
              <option value="perime">{t('fe_type_perime')}</option>
            </select>
          </label>
          <label>{t('fe_priorite')}
            <select name="priorite" value={form.priorite} onChange={changer} required>
              <option value="standard">{t('fe_prio_standard')}</option>
              <option value="haute">{t('fe_prio_haute')}</option>
            </select>
          </label>
        </div>

        <div className="ligne">
          <label>{t('fe_lieu_naissance')}<input name="lieuNaissance" value={form.lieuNaissance} onChange={changer} required /></label>
          <label>{t('fe_nationalite')}<input name="nationalite" value={form.nationalite} onChange={changer} required /></label>
        </div>

        <div className="ligne">
          <label>{t('fe_profession')}<input name="profession" value={form.profession} onChange={changer} /></label>
          <label>
            {t('fe_taille')}
            <div className="taille-input-groupe">
              <input
                type="text"
                name="taille"
                value={form.taille}
                onChange={changer}
                placeholder="1m75"
              />
            </div>
          </label>
        </div>

        <label>{t('fe_adresse')}<input name="adresse" value={form.adresse} onChange={changer} required /></label>

        <label>{t('fe_situation')}
          <select name="situationMatrimoniale" value={form.situationMatrimoniale} onChange={changer} required>
            <option value="">{t('choisir')}</option>
            <option value="celibataire">{t('fe_celibataire')}</option>
            <option value="marie">{t('fe_marie')}</option>
            <option value="divorce">{t('fe_divorce')}</option>
            <option value="veuf">{t('fe_veuf')}</option>
          </select>
        </label>

        <div className="ligne">
          <label>{t('fe_nom_pere')}<input name="nomPere" value={form.nomPere} onChange={changer} /></label>
          <label>{t('fe_nom_mere')}<input name="nomMere" value={form.nomMere} onChange={changer} /></label>
        </div>

        <h2 style={{ fontSize: 16, margin: '18px 0 4px', color: '#064e2b' }}>{t('fe_lieu_retrait')}</h2>

        <label>{t('fe_ville')}
          <select value={villeId} onChange={changerVille} required>
            <option value="">{t('fe_choisir_ville')}</option>
            {villes.map((v) => <option key={v.ID} value={v.ID}>{v.NOM}</option>)}
          </select>
        </label>

        <label>{t('fe_centre')}
          <select value={centreId} onChange={changerCentre} required disabled={!villeId}>
            <option value="">{villeId ? t('fe_choisir_centre') : t('fe_dabord_ville')}</option>
            {centres.map((c) => <option key={c.ID} value={c.ID}>{c.NOM}</option>)}
          </select>
        </label>

        <label>{t('fe_commissariat')}
          <select value={commissariatId} onChange={(e) => setCommissariatId(e.target.value)} required disabled={!centreId}>
            <option value="">{centreId ? t('fe_choisir_commissariat') : t('fe_dabord_centre')}</option>
            {commissariats.map((co) => <option key={co.ID} value={co.ID}>{co.NOM}</option>)}
          </select>
        </label>

        <button type="submit" disabled={enCours}>
          {enCours ? t('fe_envoi') : t('fe_bouton')}
        </button>
      </form>
    </div>
  );
}

export default FormulaireEnrolement;