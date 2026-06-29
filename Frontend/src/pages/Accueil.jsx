import './Accueil.css';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import SelecteurLangue from './SelecteurLangue';

function Accueil() {
  const naviguer = useNavigate();
  const { t } = useTranslation();
  return (
    <div className="accueil">
      <header className="navbar">
        <div className="navbar-logo">
          <span className="logo-icon">🛡️</span>
          <strong>{t('nav_logo')}</strong>
        </div>
        <nav className="navbar-liens">
          <a href="#" className="lien-actif">{t('nav_accueil')}</a>
          <a href="#">{t('nav_apropos')}</a>
        </nav>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <SelecteurLangue />
          <button className="btn-connexion" onClick={() => naviguer('/connexion')}>{t('se_connecter')}</button>
        </div>
      </header>

      <main className="hero">
        <div className="hero-texte">
          <span className="badge">{t('badge')}</span>
          <h1>
            {t('h1_1')}<span className="surligne">{t('h1_surligne')}</span>{t('h1_2')}
          </h1>
          <p>{t('hero_p')}</p>
          <button className="btn-principal" onClick={() => naviguer('/inscription')}>{t('btn_commencer')}</button>
          <div className="hero-garanties">
            <span>{t('garantie_chiffre')}</span>
            <span>{t('garantie_rgpd')}</span>
          </div>
        </div>

        <div className="hero-visuel">
          <div className="carte-cni">
            <div className="carte-entete">
              <span>{t('carte_pays')}</span>
              <span className="carte-sous-titre">{t('carte_titre')}</span>
            </div>
            <div className="carte-corps">
              <div className="carte-photo"></div>
              <div className="carte-infos">
                <span>{t('carte_nom')}</span>
                <span>{t('carte_prenom')}</span>
                <span>{t('carte_ne_le')}</span>
              </div>
            </div>
            <div className="carte-puce"></div>
          </div>
        </div>
      </main>
    </div>
  );
}

export default Accueil;