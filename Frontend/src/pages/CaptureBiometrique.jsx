import { useState, useRef, useEffect } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { FaceLandmarker, FilesetResolver } from '@mediapipe/tasks-vision';
import { useTranslation } from 'react-i18next';
import api from '../services/api';
import './CaptureBiometrique.css';

function CaptureBiometrique() {
  const { id } = useParams();
  const naviguer = useNavigate();
  const { t } = useTranslation();
  const utilisateur = JSON.parse(localStorage.getItem('utilisateur') || 'null');

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const fluxRef = useRef(null);
  const morceauxRef = useRef([]);
  const enregistreurRef = useRef(null);

  const landmarkerRef = useRef(null);
  const rafRef = useRef(null);
  const yeuxFermesRef = useRef(false);
  const detectionActiveRef = useRef(false);
  const lastTimeRef = useRef(-1);

  const [cameraActive, setCameraActive] = useState(false);
  const [vivaciteOk, setVivaciteOk] = useState(false);
  const [vivaciteStatut, setVivaciteStatut] = useState('init');
  const [sessionActive, setSessionActive] = useState(false);
  const [photo, setPhoto] = useState(null);
  const [pouceDroit, setPouceDroit] = useState(null);
  const [pouceGauche, setPouceGauche] = useState(null);
  const [video, setVideo] = useState(null);
  const [attestation, setAttestation] = useState(false);
  const [message, setMessage] = useState(null);
  const [erreur, setErreur] = useState(null);
  const [envoiEnCours, setEnvoiEnCours] = useState(false);

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (landmarkerRef.current) landmarkerRef.current.close();
      if (enregistreurRef.current && enregistreurRef.current.state !== 'inactive') enregistreurRef.current.stop();
      if (fluxRef.current) fluxRef.current.getTracks().forEach((tr) => tr.stop());
    };
  }, []);

  if (!utilisateur) {
    return <Navigate to="/connexion" replace />;
  }

  const detecterClignement = () => {
    const v = videoRef.current;
    const landmarker = landmarkerRef.current;
    if (!v || !landmarker || !detectionActiveRef.current) return;

    if (v.currentTime !== lastTimeRef.current && v.videoWidth > 0) {
      lastTimeRef.current = v.currentTime;
      try {
        const res = landmarker.detectForVideo(v, performance.now());
        const bs = res.faceBlendshapes && res.faceBlendshapes[0];
        if (bs) {
          const score = (n) => bs.categories.find((c) => c.categoryName === n)?.score || 0;
          const ferme = (score('eyeBlinkLeft') + score('eyeBlinkRight')) / 2;
          if (ferme > 0.45) {
            yeuxFermesRef.current = true;
          } else if (ferme < 0.2 && yeuxFermesRef.current) {
            yeuxFermesRef.current = false;
            detectionActiveRef.current = false;
            setVivaciteOk(true);
            setVivaciteStatut('ok');
            return;
          }
        }
      } catch (e) { /* image ignorée */ }
    }
    rafRef.current = requestAnimationFrame(detecterClignement);
  };

  const activerCamera = async () => {
    setErreur(null);
    try {
      const flux = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      fluxRef.current = flux;
      if (videoRef.current) videoRef.current.srcObject = flux;
      setCameraActive(true);

      setVivaciteStatut('chargement');
      const fileset = await FilesetResolver.forVisionTasks('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision/wasm');
      landmarkerRef.current = await FaceLandmarker.createFromOptions(fileset, {
        baseOptions: { modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task' },
        outputFaceBlendshapes: true,
        runningMode: 'VIDEO',
        numFaces: 1,
      });
      detectionActiveRef.current = true;
      setVivaciteStatut('pret');
      rafRef.current = requestAnimationFrame(detecterClignement);
    } catch (err) {
      setErreur(t('bio_err_camera'));
    }
  };

  // Capture un instantané du flux vidéo en cours (visage ou pouce)
  const capturerImage = (setter) => {
    const v = videoRef.current;
    const c = canvasRef.current;
    if (!v || !c || v.videoWidth === 0) return;
    c.width = v.videoWidth;
    c.height = v.videoHeight;
    c.getContext('2d').drawImage(v, 0, 0, c.width, c.height);
    c.toBlob((blob) => setter({ blob, url: URL.createObjectURL(blob) }), 'image/png');
  };

  // Démarre l'enregistrement vidéo CONTINU de toute la session
  const demarrerSession = () => {
    if (!vivaciteOk) {
      setErreur(t('bio_err_vivacite'));
      return;
    }
    setErreur(null);
    morceauxRef.current = [];
    try {
      const rec = new MediaRecorder(fluxRef.current, { mimeType: 'video/webm' });
      enregistreurRef.current = rec;
      rec.ondataavailable = (e) => { if (e.data.size > 0) morceauxRef.current.push(e.data); };
      rec.onstop = () => {
        const blob = new Blob(morceauxRef.current, { type: 'video/webm' });
        setVideo({ blob, url: URL.createObjectURL(blob) });
        setSessionActive(false);
      };
      rec.start();
      setSessionActive(true);
    } catch (e) {
      setErreur(t('bio_err_envoi'));
    }
  };

  // Arrête l'enregistrement (toutes les captures doivent être faites avant)
  const terminerSession = () => {
    const rec = enregistreurRef.current;
    if (rec && rec.state !== 'inactive') rec.stop();
  };

  const envoyer = async () => {
    setErreur(null);
    setMessage(null);
    if (!photo || !video || !pouceDroit || !pouceGauche) {
      setErreur(t('bio_err_manque'));
      return;
    }
    if (!attestation) {
      setErreur(t('bio_err_attestation'));
      return;
    }
    setEnvoiEnCours(true);
    try {
      const envoiPiece = async (type, blob, nom) => {
        const fd = new FormData();
        fd.append('typeDocument', type);
        fd.append('fichier', blob, nom);
        await api.post(`/dossiers/${id}/documents`, fd);
      };
      await envoiPiece('photo_faciale', photo.blob, 'photo_faciale.png');
      await envoiPiece('video_verification', video.blob, 'verification_presence.webm');
      await envoiPiece('empreinte_pouce_droit', pouceDroit.blob, 'pouce_droit.png');
      await envoiPiece('empreinte_pouce_gauche', pouceGauche.blob, 'pouce_gauche.png');
      setMessage(t('bio_succes'));
    } catch (err) {
      setErreur(err.response?.data?.erreur || t('bio_err_envoi'));
    } finally {
      setEnvoiEnCours(false);
    }
  };

  const toutCapture = photo && pouceDroit && pouceGauche;

  return (
    <div className="bio">
      <header className="bio-entete">
        <strong>🛡️ {t('bio_titre_entete')}</strong>
        <button className="bio-retour" onClick={() => naviguer(`/dossier/${id}/documents`)}>{t('bio_documents')}</button>
      </header>

      <main className="bio-contenu">
        <h1>{t('bio_h1')}</h1>
        <p className="bio-soustitre">{t('bio_soustitre')}</p>

        {message && <div className="alerte succes">{message}</div>}
        {erreur && <div className="alerte erreur">{erreur}</div>}

        {cameraActive && !video && (
          <div className={`bio-vivacite ${vivaciteOk ? 'ok' : ''}`}>
            {vivaciteStatut === 'chargement' && t('bio_viv_chargement')}
            {vivaciteStatut === 'pret' && t('bio_viv_pret')}
            {vivaciteStatut === 'ok' && t('bio_viv_ok')}
          </div>
        )}

        <div className="bio-zone">
          <video ref={videoRef} autoPlay playsInline muted className="bio-video" />
          <canvas ref={canvasRef} style={{ display: 'none' }} />
        </div>

        {!cameraActive ? (
          <button className="bio-bouton" onClick={activerCamera}>{t('bio_activer')}</button>
        ) : !video ? (
          !sessionActive ? (
            <button className="bio-bouton" onClick={demarrerSession} disabled={!vivaciteOk}>
              {t('bio_demarrer_session')}
            </button>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', alignItems: 'center' }}>
              <p className="bio-soustitre" style={{ margin: 0 }}>{t('bio_session_consigne')}</p>
              <div className="bio-actions">
                <button className="bio-bouton" onClick={() => capturerImage(setPhoto)}>
                  {photo ? '✓ ' : ''}{t('bio_capturer_visage')}
                </button>
                <button className="bio-bouton" onClick={() => capturerImage(setPouceDroit)}>
                  {pouceDroit ? '✓ ' : ''}{t('bio_capturer_pouce_droit')}
                </button>
                <button className="bio-bouton" onClick={() => capturerImage(setPouceGauche)}>
                  {pouceGauche ? '✓ ' : ''}{t('bio_capturer_pouce_gauche')}
                </button>
              </div>
              <p className="bio-soustitre" style={{ margin: 0, fontStyle: 'italic' }}>{t('bio_pouce_consigne')}</p>
              <button className="bio-envoyer" onClick={terminerSession} disabled={!toutCapture}>
                {t('bio_terminer_session')}
              </button>
            </div>
          )
        ) : null}

        <div className="bio-apercus">
          {photo && (
            <div className="bio-apercu">
              <h3>{t('bio_photo_capturee')}</h3>
              <img src={photo.url} alt="visage" />
            </div>
          )}
          {pouceDroit && (
            <div className="bio-apercu">
              <h3>{t('bio_pouce_droit')}</h3>
              <img src={pouceDroit.url} alt="pouce droit" />
            </div>
          )}
          {pouceGauche && (
            <div className="bio-apercu">
              <h3>{t('bio_pouce_gauche')}</h3>
              <img src={pouceGauche.url} alt="pouce gauche" />
            </div>
          )}
          {video && (
            <div className="bio-apercu">
              <h3>{t('bio_video_enregistree')}</h3>
              <video src={video.url} controls />
            </div>
          )}
        </div>

        {video && (
          <>
            <label style={{ display: 'flex', gap: '0.5rem', alignItems: 'flex-start', margin: '1rem auto', maxWidth: '520px' }}>
              <input type="checkbox" checked={attestation} onChange={(e) => setAttestation(e.target.checked)} style={{ marginTop: '0.25rem' }} />
              <span>{t('bio_attestation')}</span>
            </label>
            <button className="bio-envoyer" onClick={envoyer} disabled={envoiEnCours || !attestation}>
              {envoiEnCours ? t('bio_envoi') : t('bio_envoyer')}
            </button>
          </>
        )}
      </main>
    </div>
  );
}

export default CaptureBiometrique;