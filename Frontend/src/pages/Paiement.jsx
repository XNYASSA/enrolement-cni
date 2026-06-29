import { useState, useEffect } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api from '../services/api';
import mtnLogo from '../assets/mtnmoney.png';
import orangeLogo from '../assets/orangemoney.png';
import './Paiement.css';

const OPERATEURS = { orange_money: 'Orange Money', mtn_momo: 'MTN Mobile Money' };
const MONTANT = 10000;

function Paiement() {
  const { id } = useParams();
  const naviguer = useNavigate();
  const { t } = useTranslation();
  const utilisateur = JSON.parse(localStorage.getItem('utilisateur') || 'null');

  const [paiement, setPaiement] = useState(null);
  const [operateur, setOperateur] = useState('mtn_momo');
  const [numero, setNumero] = useState('');
  const [erreur, setErreur] = useState(null);
  const [charge, setCharge] = useState(false);

  // États pour la simulation USSD
  const [etape, setEtape] = useState('form'); // form, chargement, ussd, pin, succes
  const [pin, setPin] = useState('');
  const [pinErreur, setPinErreur] = useState(false);
  const [numeroTransaction, setNumeroTransaction] = useState('');

  useEffect(() => {
    const charger = async () => {
      try {
        const rep = await api.get(`/dossiers/${id}/paiement`);
        setPaiement(rep.data.paiement);
      } catch (err) {
        // ignore
      } finally {
        setCharge(true);
      }
    };
    charger();
  }, [id]);

  if (!utilisateur) {
    return <Navigate to="/connexion" replace />;
  }

  // Valider le numéro camerounais
  const validerNumero = (num) => {
    return /^[67]\d{8}$/.test(num);
  };

  // Démarrer le paiement
  const demarrerPaiement = async (e) => {
    e.preventDefault();
    setErreur(null);
    setPinErreur(false);

    if (!numero.trim()) {
      setErreur('Veuillez entrer votre numéro de téléphone');
      return;
    }

    if (!validerNumero(numero)) {
      setErreur('Numéro invalide. Entrez un numéro camerounais (9 chiffres commençant par 6 ou 7)');
      return;
    }

    // Simulation du chargement USSD
    setEtape('chargement');
    setTimeout(() => {
      setEtape('ussd');
      setPin('');
      setPinErreur(false);
    }, 2000);
  };

  // Valider le PIN
  const validerPin = () => {
    if (pin.length !== 4) {
      setPinErreur(true);
      return;
    }

    // Simulation de la validation
    setPinErreur(false);
    setEtape('succes');

    // Générer un faux numéro de transaction
    const ref = `REF${Date.now().toString().slice(-8)}`;
    const numTx = `TXN${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
    setNumeroTransaction(numTx);

    // Appeler l'API pour enregistrer le paiement
    setTimeout(() => {
      enregistrerPaiement(ref);
    }, 1500);
  };

  const enregistrerPaiement = async (ref) => {
    try {
      const rep = await api.post(`/dossiers/${id}/paiement`, {
        operateur,
        numeroTelephone: numero,
        reference: ref,
        montant: MONTANT,
        statut: 'paye'
      });
      setPaiement(rep.data.paiement);
    } catch (err) {
      console.error(err);
    }
  };

  const ref = paiement && (paiement.REFERENCE || paiement.reference);
  const op = paiement && (paiement.OPERATEUR || paiement.operateur);
  const estPaye = paiement && (paiement.STATUT === 'paye' || paiement.statut === 'paye');

  return (
    <div className="pay">
      <header className="pay-entete">
        <strong>💳 {t('pay_titre')}</strong>
        <button className="pay-retour" onClick={() => naviguer('/tableau-de-bord')}>{t('tableau_de_bord')}</button>
      </header>

      <main className="pay-zone">
        <div className="pay-carte">
          {!charge ? (
            <div className="pay-chargement">
              <div className="spinner"></div>
              <p>{t('chargement')}</p>
            </div>
          ) : estPaye ? (
            <div className="pay-ok">
              <div className="pay-ok-icone">✓</div>
              <h2>{t('pay_effectue')}</h2>
              <div className="pay-ok-details">
                <div className="pay-ok-ligne">
                  <span>Montant payé</span>
                  <b>10 000 FCFA</b>
                </div>
                <div className="pay-ok-ligne">
                  <span>Opérateur</span>
                  <b>{OPERATEURS[op] || op}</b>
                </div>
                <div className="pay-ok-ligne">
                  <span>Numéro</span>
                  <b>{numero}</b>
                </div>
                <div className="pay-ok-ligne">
                  <span>Référence</span>
                  <b>{ref}</b>
                </div>
              </div>
              <button className="pay-bouton pay-bouton-ok" onClick={() => naviguer(`/dossier/${id}/recepisse`)}>
                📄 Voir le reçu
              </button>
            </div>
          ) : etape === 'form' ? (
            <form onSubmit={demarrerPaiement}>
              {erreur && <div className="alerte erreur">{erreur}</div>}

              {/* Montant à payer */}
              <div className="pay-montant">
                <span>Montant à payer</span>
                <b>{MONTANT.toLocaleString('fr-FR')} FCFA</b>
              </div>

              {/* Sélection opérateur */}
              <p className="pay-label">Choisissez votre opérateur</p>
              <div className="pay-operateurs">
                <label className={`pay-op-btn ${operateur === 'mtn_momo' ? 'actif' : ''}`}>
                  <input
                    type="radio"
                    name="op"
                    value="mtn_momo"
                    checked={operateur === 'mtn_momo'}
                    onChange={(e) => setOperateur(e.target.value)}
                  />
                  <div className="pay-op-contenu">
                    <img src={mtnLogo} alt="MTN Mobile Money" className="pay-op-logo-img" />
                    <div className="pay-op-texte">
                      <div className="pay-op-nom">MTN Mobile Money</div>
                      <div className="pay-op-desc">Numéro 650-699 ou 670-699</div>
                    </div>
                  </div>
                </label>

                <label className={`pay-op-btn ${operateur === 'orange_money' ? 'actif' : ''}`}>
                  <input
                    type="radio"
                    name="op"
                    value="orange_money"
                    checked={operateur === 'orange_money'}
                    onChange={(e) => setOperateur(e.target.value)}
                  />
                  <div className="pay-op-contenu">
                    <img src={orangeLogo} alt="Orange Money" className="pay-op-logo-img" />
                    <div className="pay-op-texte">
                      <div className="pay-op-nom">Orange Money</div>
                      <div className="pay-op-desc">Numéro 610-619 ou 650-659</div>
                    </div>
                  </div>
                </label>
              </div>

              {/* Saisie numéro */}
              <div className="pay-champ">
                <label>Numéro de téléphone</label>
                <div className="pay-input-groupe">
                  <span className="pay-prefix">🇨🇲 +237</span>
                  <input
                    type="tel"
                    value={numero}
                    onChange={(e) => setNumero(e.target.value)}
                    placeholder="6XXXXXXXX"
                    maxLength="9"
                    pattern="[67][0-9]{8}"
                  />
                </div>
              </div>

              <button className="pay-bouton" type="submit">
                💰 Valider le paiement
              </button>
              <p className="pay-note">ℹ️ Simulation sécurisée. Aucun paiement réel n'est effectué.</p>
            </form>
          ) : etape === 'chargement' ? (
            <div className="pay-ussd-chargement">
              <div className="spinner"></div>
              <p className="pay-ussd-titre">Initiation de la transaction...</p>
              <p className="pay-ussd-desc">Connexion à {OPERATEURS[operateur]}...</p>
            </div>
          ) : etape === 'ussd' ? (
            <div className="pay-ussd-modal">
              <div className="pay-phone">
                <div className="pay-phone-header">
                  <span>9:41</span>
                  <div className="pay-phone-icons">📶 📡 🔋</div>
                </div>
                <div className="pay-phone-corps">
                  <div className="pay-ussd-message">
                    <p><strong>{OPERATEURS[operateur]}</strong></p>
                    <p>Frais d'enrôlement CNI: {MONTANT.toLocaleString('fr-FR')} FCFA</p>
                    <p>N° Téléphone: +237{numero}</p>
                    <p style={{ marginTop: '12px', borderTop: '1px solid #ddd', paddingTop: '12px' }}>
                      <strong>Entrez votre code secret pour valider</strong>
                    </p>
                  </div>

                  <div className="pay-pin-input">
                    {[0, 1, 2, 3].map((i) => (
                      <input
                        key={i}
                        type="password"
                        maxLength="1"
                        value={pin[i] || ''}
                        onChange={(e) => {
                          const nouveauPin = pin.split('');
                          nouveauPin[i] = e.target.value;
                          setPin(nouveauPin.join(''));
                          if (e.target.value && i < 3) {
                            e.target.nextSibling?.focus();
                          }
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Backspace' && !pin[i] && i > 0) {
                            e.target.previousSibling?.focus();
                          }
                        }}
                        className={pinErreur ? 'erreur' : ''}
                      />
                    ))}
                  </div>
                  {pinErreur && <p className="pay-pin-erreur">Code invalide</p>}

                  <button
                    className="pay-bouton-pin"
                    onClick={validerPin}
                    disabled={pin.length !== 4}
                  >
                    Valider
                  </button>
                </div>
              </div>
            </div>
          ) : etape === 'succes' ? (
            <div className="pay-succes">
              <div className="pay-succes-animation">
                <div className="checkmark"></div>
              </div>
              <h2>Paiement réussi !</h2>
              <div className="pay-succes-details">
                <div className="pay-succes-ligne">
                  <span>Numéro de transaction</span>
                  <b>{numeroTransaction}</b>
                </div>
                <div className="pay-succes-ligne">
                  <span>Montant</span>
                  <b>{MONTANT.toLocaleString('fr-FR')} FCFA</b>
                </div>
                <div className="pay-succes-ligne">
                  <span>Opérateur</span>
                  <b>{OPERATEURS[operateur]}</b>
                </div>
              </div>
              <p className="pay-succes-msg">Redirection en cours...</p>
            </div>
          ) : null}
        </div>
      </main>
    </div>
  );
}

export default Paiement;