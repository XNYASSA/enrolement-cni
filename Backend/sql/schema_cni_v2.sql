-- ============================================================================
--  SCHEMA PRINCIPAL - Tables de base pour la gestion des dossiers CNI (v2)
--  Script robuste avec gestion des erreurs
-- ============================================================================

-- Supprime les tables si elles existent (avec gestion d'erreur)
BEGIN
  EXECUTE IMMEDIATE 'DROP TABLE journal_actions';
  EXCEPTION WHEN OTHERS THEN NULL;
END;
/
BEGIN
  EXECUTE IMMEDIATE 'DROP TABLE paiements';
  EXCEPTION WHEN OTHERS THEN NULL;
END;
/
BEGIN
  EXECUTE IMMEDIATE 'DROP TABLE documents';
  EXCEPTION WHEN OTHERS THEN NULL;
END;
/
BEGIN
  EXECUTE IMMEDIATE 'DROP TABLE dossiers_cni';
  EXCEPTION WHEN OTHERS THEN NULL;
END;
/
BEGIN
  EXECUTE IMMEDIATE 'DROP TABLE commissariats';
  EXCEPTION WHEN OTHERS THEN NULL;
END;
/
BEGIN
  EXECUTE IMMEDIATE 'DROP TABLE centres_retrait';
  EXCEPTION WHEN OTHERS THEN NULL;
END;
/
BEGIN
  EXECUTE IMMEDIATE 'DROP TABLE villes';
  EXCEPTION WHEN OTHERS THEN NULL;
END;
/
BEGIN
  EXECUTE IMMEDIATE 'DROP TABLE utilisateurs';
  EXCEPTION WHEN OTHERS THEN NULL;
END;
/
BEGIN
  EXECUTE IMMEDIATE 'DROP TABLE administrateurs';
  EXCEPTION WHEN OTHERS THEN NULL;
END;
/

-- ============================================================================
-- TABLE 1: utilisateurs
-- ============================================================================
CREATE TABLE utilisateurs (
    id                      NUMBER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nom                     VARCHAR2(100) NOT NULL,
    prenom                  VARCHAR2(100) NOT NULL,
    date_naissance          DATE,
    sexe                    VARCHAR2(10),
    email                   VARCHAR2(255) NOT NULL UNIQUE,
    telephone               VARCHAR2(20),
    mot_de_passe_hash       VARCHAR2(255) NOT NULL,
    token_verif             VARCHAR2(64),
    email_verifie           NUMBER(1,0) DEFAULT 0,
    token_reset             VARCHAR2(64),
    token_reset_expire      TIMESTAMP,
    date_creation           TIMESTAMP DEFAULT SYSTIMESTAMP NOT NULL
);

CREATE INDEX ix_utilisateurs_email ON utilisateurs(email);
COMMIT;

-- ============================================================================
-- TABLE 2: administrateurs
-- ============================================================================
CREATE TABLE administrateurs (
    id                      NUMBER PRIMARY KEY,
    nom                     VARCHAR2(100) NOT NULL,
    email                   VARCHAR2(255) NOT NULL UNIQUE,
    mot_de_passe_hash       VARCHAR2(255) NOT NULL,
    role                    VARCHAR2(50) DEFAULT 'agent'
);

CREATE INDEX ix_administrateurs_email ON administrateurs(email);
COMMIT;

-- ============================================================================
-- TABLE 3: villes
-- ============================================================================
CREATE TABLE villes (
    id                      NUMBER PRIMARY KEY,
    nom                     VARCHAR2(100) NOT NULL UNIQUE
);

COMMIT;

-- ============================================================================
-- TABLE 4: centres_retrait
-- ============================================================================
CREATE TABLE centres_retrait (
    id                      NUMBER PRIMARY KEY,
    nom                     VARCHAR2(100) NOT NULL,
    ville_id                NUMBER NOT NULL REFERENCES villes(id)
);

CREATE INDEX ix_centre_ville ON centres_retrait(ville_id);
COMMIT;

-- ============================================================================
-- TABLE 5: commissariats
-- ============================================================================
CREATE TABLE commissariats (
    id                      NUMBER PRIMARY KEY,
    nom                     VARCHAR2(100) NOT NULL,
    centre_id               NUMBER NOT NULL REFERENCES centres_retrait(id)
);

CREATE INDEX ix_commissariat_centre ON commissariats(centre_id);
COMMIT;

-- ============================================================================
-- TABLE 6: dossiers_cni
-- ============================================================================
CREATE TABLE dossiers_cni (
    id                      NUMBER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    utilisateur_id          NUMBER NOT NULL REFERENCES utilisateurs(id),
    numero_dossier          VARCHAR2(50) NOT NULL UNIQUE,
    statut                  VARCHAR2(20) DEFAULT 'en_attente',
    date_soumission         TIMESTAMP DEFAULT SYSTIMESTAMP,
    date_traitement         TIMESTAMP,
    observations_admin      VARCHAR2(1000),
    lieu_naissance          VARCHAR2(100),
    profession              VARCHAR2(100),
    adresse                 VARCHAR2(255),
    taille                  VARCHAR2(10),
    nationalite             VARCHAR2(50),
    situation_matrimoniale  VARCHAR2(50),
    nom_pere                VARCHAR2(100),
    nom_mere                VARCHAR2(100),
    commissariat_id         NUMBER REFERENCES commissariats(id),
    type_demande            VARCHAR2(50),
    priorite                VARCHAR2(20) DEFAULT 'standard'
);

CREATE INDEX ix_dossier_util ON dossiers_cni(utilisateur_id);
CREATE INDEX ix_dossier_statut ON dossiers_cni(statut);
CREATE INDEX ix_dossier_date ON dossiers_cni(date_soumission);
COMMIT;

-- ============================================================================
-- TABLE 7: documents
-- ============================================================================
CREATE TABLE documents (
    id                      NUMBER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    utilisateur_id          NUMBER NOT NULL REFERENCES utilisateurs(id),
    dossier_id              NUMBER NOT NULL REFERENCES dossiers_cni(id),
    type_document           VARCHAR2(50) NOT NULL,
    nom_fichier             VARCHAR2(255) NOT NULL,
    chemin_fichier          VARCHAR2(255) NOT NULL,
    date_upload             TIMESTAMP DEFAULT SYSTIMESTAMP
);

CREATE INDEX ix_doc_dossier ON documents(dossier_id);
COMMIT;

-- ============================================================================
-- TABLE 8: paiements
-- ============================================================================
CREATE TABLE paiements (
    id                      NUMBER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    dossier_id              NUMBER NOT NULL REFERENCES dossiers_cni(id),
    montant                 NUMBER(10,2) NOT NULL,
    operateur               VARCHAR2(50),
    numero_telephone        VARCHAR2(20),
    reference               VARCHAR2(100),
    statut                  VARCHAR2(20) DEFAULT 'en_attente',
    date_paiement           TIMESTAMP DEFAULT SYSTIMESTAMP
);

CREATE INDEX ix_paiement_dossier ON paiements(dossier_id);
COMMIT;

-- ============================================================================
-- TABLE 9: journal_actions (dépendances : administrateurs, dossiers_cni)
-- ============================================================================
CREATE TABLE journal_actions (
    id                      NUMBER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    administrateur_id       NUMBER NOT NULL REFERENCES administrateurs(id),
    dossier_id              NUMBER REFERENCES dossiers_cni(id),
    action                  VARCHAR2(50) NOT NULL,
    details                 VARCHAR2(500),
    date_action             TIMESTAMP DEFAULT SYSTIMESTAMP NOT NULL
);

CREATE INDEX ix_journal_admin ON journal_actions(administrateur_id);
CREATE INDEX ix_journal_dossier ON journal_actions(dossier_id);
COMMIT;

-- ============================================================================
-- VERIFICATION FINALE
-- ============================================================================
SELECT 'Schema CNI v2 creé avec succes !' AS message FROM DUAL;
SELECT table_name FROM user_tables WHERE table_name IN ('UTILISATEURS','ADMINISTRATEURS','VILLES','CENTRES_RETRAIT','COMMISSARIATS','DOSSIERS_CNI','DOCUMENTS','PAIEMENTS','JOURNAL_ACTIONS') ORDER BY table_name;
