import { useState, useEffect, useRef } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { QRCodeCanvas } from 'qrcode.react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { useTranslation } from 'react-i18next';
import api from '../services/api';
import './Recepisse.css';

function Recepisse() {
  const { id } = useParams();
  const naviguer = useNavigate();
  const { t } = useTranslation();
  const utilisateur = JSON.parse(localStorage.getItem('utilisateur') || 'null');

  const feuilleRef = useRef(null);

  const [dossier, setDossier] = useState(null);
  const [photoUrl, setPhotoUrl] = useState(null);
  const [erreur, setErreur] = useState(null);
  const [charge, setCharge] = useState(false);
  const [pdfEnCours, setPdfEnCours] = useState(false);

  useEffect(() => {
    const charger = async () => {
      try {
        const rep = await api.get(`/dossiers/${id}`);
        setDossier(rep.data.dossier);
        const photo = (rep.data.documents || []).find((d) => d.TYPE_DOCUMENT === 'photo_faciale');
        if (photo) {
          try {
            const img = await api.get(`/documents/${photo.ID}/telecharger`, { responseType: 'blob' });
            setPhotoUrl(URL.createObjectURL(img.data));
          } catch (e) { /* pas de photo */ }
        }
      } catch (err) {
        setErreur(err.response?.data?.erreur || 'Impossible de charger le dossier.');
      } finally {
        setCharge(true);
      }
    };
    charger();
  }, [id]);

  if (!utilisateur) {
    return <Navigate to="/connexion" replace />;
  }

  const formaterDateHeure = (d) => (d ? new Date(d).toLocaleString('fr-FR') : '—');
  const formaterDate = (d) => (d ? new Date(d).toLocaleDateString('fr-FR') : '—');
  const statut = (s) => t('statut_' + s);

  const telechargerPdf = async () => {
    if (!feuilleRef.current) return;
    setErreur(null);
    setPdfEnCours(true);
    try {
      const canvas = await html2canvas(feuilleRef.current, { scale: 2, useCORS: true, backgroundColor: '#ffffff' });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const largeurPage = pdf.internal.pageSize.getWidth();
      const hauteurPage = pdf.internal.pageSize.getHeight();
      const marge = 10;
      let w = largeurPage - marge * 2;
      let h = (canvas.height * w) / canvas.width;
      if (h > hauteurPage - marge * 2) { h = hauteurPage - marge * 2; w = (canvas.width * h) / canvas.height; }
      const x = (largeurPage - w) / 2;
      pdf.addImage(imgData, 'PNG', x, marge, w, h);
      pdf.save(`recepisse_${dossier.NUMERO_DOSSIER}.pdf`);
    } catch (e) {
      setErreur(t('rec_pdf_echec'));
    } finally {
      setPdfEnCours(false);
    }
  };

  if (!charge) return <div className="rec"><p style={{ padding: 40 }}>{t('chargement')}</p></div>;
  if (!dossier) return <div className="rec"><p style={{ padding: 40 }}>{erreur || t('rec_introuvable')}</p></div>;

  const valide = dossier.STATUT === 'valide' || dossier.STATUT === 'cni_produite';
  if (!valide) {
    return (
      <div className="rec">
        <header className="rec-entete">
          <strong>🛡️ {t('rec_titre_entete')}</strong>
          <button className="rec-btn" onClick={() => naviguer('/tableau-de-bord')}>{t('tableau_de_bord')}</button>
        </header>
        <main className="rec-zone">
          <div className="rec-attente">
            <div className="rec-attente-icone">⏳</div>
            <h2>{t('rec_indispo_titre')}</h2>
            <p>{t('rec_indispo_1')}</p>
            <p>{t('rec_indispo_statut')} <b>{statut(dossier.STATUT)}</b></p>
          </div>
        </main>
      </div>
    );
  }

  const contenuQR = [
    'RÉPUBLIQUE DU CAMEROUN - CNI',
    `Récépissé: ${dossier.NUMERO_DOSSIER}`,
    `Titulaire: ${dossier.NOM} ${dossier.PRENOM}`,
    `Né(e) le: ${formaterDate(dossier.DATE_NAISSANCE)}`,
    `Retrait: ${dossier.COMMISSARIAT || '—'} (${dossier.VILLE_RETRAIT || '—'})`,
    `Statut: ${statut(dossier.STATUT)}`,
  ].join('\n');

  return (
    <div className="rec">
      <header className="rec-entete no-print">
        <strong>🛡️ {t('rec_titre_entete')}</strong>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button className="rec-btn" onClick={telechargerPdf} disabled={pdfEnCours}>{pdfEnCours ? t('rec_pdf_gen') : t('rec_pdf')}</button>
          <button className="rec-btn" onClick={() => window.print()}>{t('rec_imprimer')}</button>
          <button className="rec-btn" onClick={() => naviguer('/tableau-de-bord')}>{t('tableau_de_bord')}</button>
        </div>
      </header>

      <main className="rec-zone">
        <div className="rec-feuille" ref={feuilleRef}>
          <div className="rec-haut">
            <div>
              <div className="rec-pays">{t('carte_pays')}</div>
              <div className="rec-soustitre">{t('rec_devise')}</div>
              <h1>{t('rec_h1')}</h1>
            </div>
            <div className="rec-qr">
              <QRCodeCanvas value={contenuQR} size={110} />
            </div>
          </div>

          <div className="rec-numero">{t('rec_numero')} {dossier.NUMERO_DOSSIER}</div>

          <div className="rec-corps">
            <div className="rec-photo">
              {photoUrl ? <img src={photoUrl} alt="photo du demandeur" /> : <div className="rec-photo-vide">Photo</div>}
            </div>

            <div className="rec-grille">
              <div><span>{t('rec_titulaire')}</span><b>{dossier.NOM} {dossier.PRENOM}</b></div>
              <div><span>{t('rec_date_naissance')}</span><b>{formaterDate(dossier.DATE_NAISSANCE)}</b></div>
              <div><span>{t('rec_type')}</span><b>{dossier.TYPE_DEMANDE ? t('fe_type_' + dossier.TYPE_DEMANDE) : '—'}</b></div>
              <div><span>{t('rec_priorite')}</span><b>{dossier.PRIORITE ? t('fe_prio_' + dossier.PRIORITE) : '—'}</b></div>
              <div><span>{t('rec_date_heure')}</span><b>{formaterDateHeure(dossier.DATE_SOUMISSION)}</b></div>
              <div><span>{t('rec_statut')}</span><b>{statut(dossier.STATUT)}</b></div>
            </div>
          </div>

          <div className="rec-retrait">
            <h2>{t('rec_lieu_retrait')}</h2>
            <p><b>{t('rec_ville')}</b> {dossier.VILLE_RETRAIT || '—'}</p>
            <p><b>{t('rec_centre')}</b> {dossier.CENTRE_RETRAIT || '—'}</p>
            <p><b>{t('rec_commissariat')}</b> {dossier.COMMISSARIAT || '—'}</p>
          </div>

          <p className="rec-note">{t('rec_note')}</p>
        </div>
      </main>
    </div>
  );
}

export default Recepisse;