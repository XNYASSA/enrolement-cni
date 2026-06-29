# 📦 GUIDE DE DÉPLOIEMENT - Enrôlement CNI

## 🎯 Architecture du déploiement

```
┌─────────────────────────────────────────────────────────────────┐
│                    UTILISATEUR (Navigateur)                     │
└────────────────────────────┬────────────────────────────────────┘
                             │
                    ┌────────┴────────┐
                    ▼                 ▼
        ┌──────────────────┐  ┌──────────────────┐
        │ Frontend React   │  │  Backend API     │
        │ (Vercel)         │  │  (Render)        │
        │ HTTPS            │  │  HTTPS           │
        └──────────────────┘  └─────────┬────────┘
                                        │
                                    Ngrok
                                   Tunnel
                                   (TLS)
                                        │
                    ┌───────────────────┘
                    ▼
        ┌──────────────────────┐
        │  Oracle Database     │
        │  (Machine locale)    │
        │  localhost:1521      │
        └──────────────────────┘
```

---

## 📋 PRÉ-REQUIS

### **Sur ta machine (développement & tests)**
- ✅ Node.js v20+
- ✅ Oracle Database 21c (XE ou autres)
- ✅ Git
- ✅ Ngrok (gratuit)

### **Comptes en ligne (gratuits)**
- 🆓 Vercel (https://vercel.com) - pour le Frontend
- 🆓 Render (https://render.com) - pour le Backend
- 🆓 Ngrok (https://ngrok.com) - pour le tunnel Oracle

---

## 🔧 ÉTAPE 1 : Configurer Ngrok pour le tunnel Oracle

### **1.1 Installer Ngrok**

```bash
# Télécharger depuis https://ngrok.com/download
# Ou avec Chocolatey (Windows) :
choco install ngrok

# Ou avec npm :
npm install -g ngrok
```

### **1.2 S'authentifier avec Ngrok**

1. Crée un compte gratuit : https://ngrok.com/signup
2. Copie ton token d'authentification
3. Exécute :
   ```bash
   ngrok authtoken <TON_TOKEN_ICI>
   ```

### **1.3 Lancer le tunnel Oracle**

**EN LOCAL (pour tes tests) :**

Ouvre une fenêtre terminal DÉDIÉE et exécute :

```bash
ngrok tcp 1521
```

Tu verras :
```
Session Status                online
Account                       votre_email@example.com
Version                       3.x.x
Region                        us
Latency                       xx ms
Web Interface                 http://127.0.0.1:4040

Forwarding                    tcp://5.tcp.ngrok.io:12345 -> localhost:1521
```

⚠️ **Important** : L'URL change à chaque redémarrage. Note l'adresse `5.tcp.ngrok.io:12345`

---

## 🚀 ÉTAPE 2 : Configurer le Backend pour Render

### **2.1 Créer un compte Render**

1. Va sur https://render.com
2. Crée un compte (gratuit)
3. Connecte-toi

### **2.2 Préparer le code Backend**

Mets à jour `PFE/Backend/.env` pour Render :

```env
# UTILISER L'URL NGROK À LA PLACE DE localhost
DB_USER=PFE
DB_PASSWORD=Hortondef
DB_CONNECT_STRING=5.tcp.ngrok.io:12345/XEPDB1

PORT=3000
JWT_SECRET=votre_cle_jwt_tres_longue_et_aleatoire_minimum_32_caracteres
JWT_EXPIRES_IN=12h

SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=nyassaxavier0@gmail.com
SMTP_PASS=uxwabyzbepcshugz
MAIL_FROM="Enrôlement CNI <nyassaxavier0@gmail.com>"

APP_URL=https://votre_domaine_vercel.vercel.app
```

⚠️ **Ne mets PAS `.env` sur GitHub** - Il est dans `.gitignore` ✅

### **2.3 Créer un `Procfile` pour Render**

Crée le fichier `PFE/Backend/Procfile` :

```
web: node server.js
```

### **2.4 Vérifier le `package.json`**

Assure-toi que `PFE/Backend/package.json` a :

```json
{
  "name": "enrolement-cni-backend",
  "version": "1.0.0",
  "engines": {
    "node": "20.x"
  },
  "scripts": {
    "start": "node server.js",
    "dev": "nodemon server.js"
  }
}
```

### **2.5 Déployer sur Render**

1. Va sur https://render.com/dashboard
2. Clique **"New +"** → **"Web Service"**
3. Sélectionne **"Connect a repository"** (ou upload le code)
4. Sélectionne `PFE/Backend`
5. Configure :
   - **Name** : `enrolement-cni-backend`
   - **Runtime** : `Node`
   - **Build Command** : `npm install`
   - **Start Command** : `npm start`
   - **Plan** : Free (gratuit)

6. **Environment Variables** : Ajoute toutes les variables du `.env` :
   ```
   DB_USER=PFE
   DB_PASSWORD=Hortondef
   DB_CONNECT_STRING=5.tcp.ngrok.io:12345/XEPDB1
   JWT_SECRET=...
   ...
   ```

7. Clique **"Deploy"**

⏳ Attends 5-10 minutes. Tu auras une URL comme : `https://enrolement-cni-backend.onrender.com`

---

## 🎨 ÉTAPE 3 : Configurer le Frontend pour Vercel

### **3.1 Créer un compte Vercel**

1. Va sur https://vercel.com
2. Crée un compte (gratuit avec GitHub)
3. Connecte-toi

### **3.2 Mettre à jour l'API URL du Frontend**

Édite `PFE/Frontend/src/services/api.js` :

```javascript
import axios from 'axios';

const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || '/api',
});

// Intercepteurs...
```

Crée `PFE/Frontend/.env.local` (pour le développement) :

```
VITE_API_URL=http://localhost:3000/api
```

Et pour Vercel, crée `PFE/Frontend/.env.production` :

```
VITE_API_URL=https://enrolement-cni-backend.onrender.com/api
```

Mets à jour le composant pour utiliser :

```javascript
const baseURL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';
const api = axios.create({ baseURL });
```

### **3.3 Déployer sur Vercel**

1. Va sur https://vercel.com/dashboard
2. Clique **"Add New"** → **"Project"**
3. Sélectionne **"Import Git Repository"**
4. Sélectionne ton dépôt GitHub
5. Configure :
   - **Framework Preset** : `Vite`
   - **Root Directory** : `PFE/Frontend`
   - **Build Command** : `npm run build`
   - **Output Directory** : `dist`

6. **Environment Variables** :
   ```
   VITE_API_URL=https://enrolement-cni-backend.onrender.com/api
   ```

7. Clique **"Deploy"**

✅ Tu auras une URL Vercel : `https://votre-nom.vercel.app`

---

## 🧪 ÉTAPE 4 : Tester la chaîne complète

### **4.1 Vérifier la connexion Oracle**

```bash
# En local, avec Ngrok lancé :
sqlplus PFE/Hortondef@5.tcp.ngrok.io:12345/XEPDB1

# Ou teste depuis ton Backend Render :
curl https://enrolement-cni-backend.onrender.com/api/lieux/villes
```

### **4.2 Tester le flux complet**

1. Ouvre https://votre-nom.vercel.app
2. Fais un test complet :
   - ✅ Inscription
   - ✅ Vérification email
   - ✅ Connexion
   - ✅ Création de dossier
   - ✅ Paiement
   - ✅ Succès

---

## 📝 IMPORTANT : Transférer à ton ami

Avant la soutenance, partage ceci avec ton ami :

1. **Cloner le projet**
   ```bash
   git clone <TON_REPO>
   cd PFE
   ```

2. **Configurer le Backend en local**
   ```bash
   cd Backend
   cp .env.example .env
   # Édite .env avec ses credentials
   npm install
   npm start
   ```

3. **Lancer Ngrok sur sa machine**
   ```bash
   ngrok tcp 1521
   # Note l'URL (ex: 5.tcp.ngrok.io:12345)
   ```

4. **Mettre à jour Render avec la nouvelle URL Ngrok**
   - Va sur https://render.com
   - Édite les variables d'environnement
   - Change `DB_CONNECT_STRING` avec la nouvelle URL Ngrok

5. **Lancer le Frontend en local (optionnel)**
   ```bash
   cd Frontend
   npm install
   npm run dev
   # Accès : https://localhost:5173
   ```

---

## 🆘 Dépannage

### **Erreur : "Connection refused" Oracle**
- ✅ Vérifie que Ngrok est lancé
- ✅ Vérifie que la DB Oracle tourne
- ✅ Teste avec `sqlplus` en local

### **Erreur : "Cannot reach Backend"**
- ✅ Vérifie que Render est en ligne
- ✅ Vérifie l'URL dans le Frontend `.env`
- ✅ Regarde les logs Render : `https://render.com/dashboard`

### **Ngrok URL change à chaque redémarrage**
- Ngrok gratuit change l'URL chaque fois
- **Solution** : Payer pour une URL statique (9$/mois) ou mettre à jour Render à chaque fois
- **Alternative** : Utiliser une autre solution comme Cloudflare Tunnel (gratuit et stable)

---

## ✅ Checklist avant la soutenance

- [ ] Backend tourne sur Render
- [ ] Frontend tourne sur Vercel
- [ ] Ngrok tunnel Oracle actif
- [ ] Variables d'environnement correctes
- [ ] Test complet du flux (inscription → paiement → succès)
- [ ] Ton ami peut cloner et reproduire le setup
- [ ] Documentation partagée avec ton ami
- [ ] Credentials sécurisés (pas sur GitHub)

---

**Besoin d'aide ? Contacte-moi ! 🚀**
