import { Routes, Route } from 'react-router-dom';
import Accueil from './pages/Accueil';
import Inscription from './pages/Inscription';
import Connexion from './pages/Connexion';
import TableauDeBord from './pages/TableauDeBord';
import FormulaireEnrolement from './pages/FormulaireEnrolement';
import TeleverserDocuments from './pages/TeleverserDocuments';
import CaptureBiometrique from './pages/CaptureBiometrique';
import Recepisse from './pages/Recepisse';
import ConnexionAdmin from './pages/ConnexionAdmin';
import AdminTableauDeBord from './pages/AdminTableauDeBord';
import AdminDossiers from './pages/AdminDossiers';
import AdminDossierDetail from './pages/AdminDossierDetail';
import AdminUtilisateurs from './pages/AdminUtilisateurs';
import Paiement from './pages/Paiement';
import VerifierEmail from './pages/VerifierEmail';
import MotDePasseOublie from './pages/MotDePasseOublie';
import ReinitialiserMotDePasse from './pages/ReinitialiserMotDePasse';
import Suivi from './pages/Suivi';



function App() {
  return (
    <Routes>
      <Route path="/" element={<Accueil />} />
      <Route path="/inscription" element={<Inscription />} />
      <Route path="/connexion" element={<Connexion />} />
      <Route path="/tableau-de-bord" element={<TableauDeBord />} />
      <Route path="/nouvelle-demande" element={<FormulaireEnrolement />} />
      <Route path="/dossier/:id/documents" element={<TeleverserDocuments />} />
      <Route path="/dossier/:id/biometrie" element={<CaptureBiometrique />} />
      <Route path="/dossier/:id/recepisse" element={<Recepisse />} />
      <Route path="/admin/connexion" element={<ConnexionAdmin />} />
      <Route path="/admin" element={<AdminTableauDeBord />} />
      <Route path="/admin/dossiers" element={<AdminDossiers />} />
      <Route path="/admin/dossiers/:id" element={<AdminDossierDetail />} />
      <Route path="/admin/utilisateurs" element={<AdminUtilisateurs />} />
      <Route path="/dossier/:id/paiement" element={<Paiement />} />
      <Route path="/verifier-email" element={<VerifierEmail />} />
      <Route path="/mot-de-passe-oublie" element={<MotDePasseOublie />} />
      <Route path="/reinitialiser-mot-de-passe" element={<ReinitialiserMotDePasse />} />
      <Route path="/dossier/:id/suivi" element={<Suivi />} />
    </Routes>
  );
}

export default App;