import { useTranslation } from 'react-i18next';

function SelecteurLangue() {
  const { i18n } = useTranslation();
  const changer = (lng) => {
    i18n.changeLanguage(lng);
    localStorage.setItem('langue', lng);
  };
  const actuelle = i18n.language;
  const btn = (actif) => ({
    padding: '4px 10px', borderRadius: 6, border: '1px solid #0a7d43', cursor: 'pointer',
    background: actif ? '#0a7d43' : '#fff', color: actif ? '#fff' : '#0a7d43', fontWeight: 700, fontSize: 13,
  });
  return (
    <span style={{ display: 'inline-flex', gap: 4 }}>
      <button onClick={() => changer('fr')} style={btn(actuelle === 'fr')}>FR</button>
      <button onClick={() => changer('en')} style={btn(actuelle === 'en')}>EN</button>
    </span>
  );
}

export default SelecteurLangue;