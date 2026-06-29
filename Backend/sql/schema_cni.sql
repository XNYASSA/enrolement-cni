-- ============================================================================
--  SCHEMA PRINCIPAL - Tables de base pour la gestion des dossiers CNI
--  À exécuter EN PREMIER, avant 02_journal_actions.sql
-- ============================================================================

BEGIN EXECUTE IMMEDIATE 'DROP TABLE paiements CASCADE CONSTRAINTS';
EXCEPTION WHEN OTHERS THEN IF SQLCODE != -942 THEN RAISE; END IF; END;
/
BEGIN EXECUTE IMMEDIATE 'DROP TABLE documents CASCADE CONSTRAINTS';
EXCEPTION WHEN OTHERS THEN IF SQLCODE != -942 THEN RAISE; END IF; END;
/
BEGIN EXECUTE IMMEDIATE 'DROP TABLE dossiers_cni CASCADE CONSTRAINTS';
EXCEPTION WHEN OTHERS THEN IF SQLCODE != -942 THEN RAISE; END IF; END;
/
BEGIN EXECUTE IMMEDIATE 'DROP TABLE commissariats CASCADE CONSTRAINTS';
EXCEPTION WHEN OTHERS THEN IF SQLCODE != -942 THEN RAISE; END IF; END;
/
BEGIN EXECUTE IMMEDIATE 'DROP TABLE centres_retrait CASCADE CONSTRAINTS';
EXCEPTION WHEN OTHERS THEN IF SQLCODE != -942 THEN RAISE; END IF; END;
/
BEGIN EXECUTE IMMEDIATE 'DROP TABLE villes CASCADE CONSTRAINTS';
EXCEPTION WHEN OTHERS THEN IF SQLCODE != -942 THEN RAISE; END IF; END;
/
BEGIN EXECUTE IMMEDIATE 'DROP TABLE utilisateurs CASCADE CONSTRAINTS';
EXCEPTION WHEN OTHERS THEN IF SQLCODE != -942 THEN RAISE; END IF; END;
/
BEGIN EXECUTE IMMEDIATE 'DROP TABLE administrateurs CASCADE CONSTRAINTS';
EXCEPTION WHEN OTHERS THEN IF SQLCODE != -942 THEN RAISE; END IF; END;
/

-- ============================================================================
-- TABLE: utilisateurs
-- Description: Citoyens inscrits - données de base + authentification
-- ============================================================================
CREATE TABLE utilisateurs (
    id                      NUMBER         GENERATED ALWAYS AS IDENTITY,
    nom                     VARCHAR2(100)  NOT NULL,
    prenom                  VARCHAR2(100)  NOT NULL,
    date_naissance          DATE,
    sexe                    VARCHAR2(10),
    email                   VARCHAR2(255)  NOT NULL UNIQUE,
    telephone               VARCHAR2(20),
    mot_de_passe_hash       VARCHAR2(255)  NOT NULL,
    token_verif             VARCHAR2(64),
    email_verifie           NUMBER(1,0)    DEFAULT 0,
    token_reset             VARCHAR2(64),
    token_reset_expire      TIMESTAMP,
    date_creation           TIMESTAMP      DEFAULT SYSTIMESTAMP NOT NULL,
    --
    CONSTRAINT pk_utilisateurs PRIMARY KEY (id)
);

CREATE INDEX ix_utilisateurs_email ON utilisateurs (email);

COMMENT ON TABLE utilisateurs IS 'Citoyens inscrits dans le système';
COMMENT ON COLUMN utilisateurs.email_verifie IS '0=non vérifié, 1=vérifié';

-- ============================================================================
-- TABLE: administrateurs
-- Description: Comptes administrateurs - gestion des dossiers
-- ============================================================================
CREATE TABLE administrateurs (
    id                      NUMBER         PRIMARY KEY,
    nom                     VARCHAR2(100)  NOT NULL,
    email                   VARCHAR2(255)  NOT NULL UNIQUE,
    mot_de_passe_hash       VARCHAR2(255)  NOT NULL,
    role                    VARCHAR2(50)   DEFAULT 'agent'
);

CREATE INDEX ix_administrateurs_email ON administrateurs (email);

COMMENT ON TABLE administrateurs IS 'Administrateurs autorisés à traiter les dossiers';

-- ============================================================================
-- TABLE: villes
-- Description: Villes de retrait de la CNI
-- ============================================================================
CREATE TABLE villes (
    id                      NUMBER         PRIMARY KEY,
    nom                     VARCHAR2(100)  NOT NULL UNIQUE
);

COMMENT ON TABLE villes IS 'Villes où les citoyens peuvent retirer leur CNI';

-- ============================================================================
-- TABLE: centres_retrait
-- Description: Centres de retrait par ville
-- ============================================================================
CREATE TABLE centres_retrait (
    id                      NUMBER         PRIMARY KEY,
    nom                     VARCHAR2(100)  NOT NULL,
    ville_id                NUMBER         NOT NULL,
    --
    CONSTRAINT fk_centre_ville FOREIGN KEY (ville_id)
                              REFERENCES villes (id)
                              ON DELETE CASCADE
);

CREATE INDEX ix_centre_ville ON centres_retrait (ville_id);

COMMENT ON TABLE centres_retrait IS 'Centres de retrait de CNI par ville';

-- ============================================================================
-- TABLE: commissariats
-- Description: Commissariats rattachés aux centres de retrait
-- ============================================================================
CREATE TABLE commissariats (
    id                      NUMBER         PRIMARY KEY,
    nom                     VARCHAR2(100)  NOT NULL,
    centre_id               NUMBER         NOT NULL,
    --
    CONSTRAINT fk_commissariat_centre FOREIGN KEY (centre_id)
                                      REFERENCES centres_retrait (id)
                                      ON DELETE CASCADE
);

CREATE INDEX ix_commissariat_centre ON commissariats (centre_id);

COMMENT ON TABLE commissariats IS 'Commissariats de dépôt des dossiers CNI';

-- ============================================================================
-- TABLE: dossiers_cni
-- Description: Dossiers de demande de CNI
-- Statuts: en_attente, en_verification, valide, rejete, cni_produite
-- ============================================================================
CREATE TABLE dossiers_cni (
    id                      NUMBER         GENERATED ALWAYS AS IDENTITY,
    utilisateur_id          NUMBER         NOT NULL,
    numero_dossier          VARCHAR2(50)   NOT NULL UNIQUE,
    statut                  VARCHAR2(20)   DEFAULT 'en_attente',
    date_soumission         TIMESTAMP      DEFAULT SYSTIMESTAMP,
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
    commissariat_id         NUMBER,
    type_demande            VARCHAR2(50),
    priorite                VARCHAR2(20)   DEFAULT 'standard',
    --
    CONSTRAINT pk_dossiers_cni     PRIMARY KEY (id),
    CONSTRAINT fk_dossier_util     FOREIGN KEY (utilisateur_id)
                                   REFERENCES utilisateurs (id)
                                   ON DELETE CASCADE,
    CONSTRAINT fk_dossier_commis   FOREIGN KEY (commissariat_id)
                                   REFERENCES commissariats (id)
                                   ON DELETE SET NULL,
    CONSTRAINT ck_dossier_statut   CHECK (statut IN ('en_attente', 'en_verification', 'valide', 'rejete', 'cni_produite'))
);

CREATE INDEX ix_dossier_util    ON dossiers_cni (utilisateur_id);
CREATE INDEX ix_dossier_statut  ON dossiers_cni (statut);
CREATE INDEX ix_dossier_date    ON dossiers_cni (date_soumission);

COMMENT ON TABLE dossiers_cni IS 'Demandes de CNI avec état civil et biométrie';

-- ============================================================================
-- TABLE: documents
-- Description: Pièces justificatives (photos, vidéos, empreintes)
-- Types: photo_faciale, video_verification, empreinte_pouce_droit, empreinte_pouce_gauche
-- ============================================================================
CREATE TABLE documents (
    id                      NUMBER         GENERATED ALWAYS AS IDENTITY,
    utilisateur_id          NUMBER         NOT NULL,
    dossier_id              NUMBER         NOT NULL,
    type_document           VARCHAR2(50)   NOT NULL,
    nom_fichier             VARCHAR2(255)  NOT NULL,
    chemin_fichier          VARCHAR2(255)  NOT NULL,
    date_upload             TIMESTAMP      DEFAULT SYSTIMESTAMP,
    --
    CONSTRAINT pk_documents        PRIMARY KEY (id),
    CONSTRAINT fk_doc_util         FOREIGN KEY (utilisateur_id)
                                   REFERENCES utilisateurs (id)
                                   ON DELETE CASCADE,
    CONSTRAINT fk_doc_dossier      FOREIGN KEY (dossier_id)
                                   REFERENCES dossiers_cni (id)
                                   ON DELETE CASCADE
);

CREATE INDEX ix_doc_dossier ON documents (dossier_id);

COMMENT ON TABLE documents IS 'Fichiers justificatifs (photo, vidéo, empreintes digitales)';

-- ============================================================================
-- TABLE: paiements
-- Description: Suivi des paiements pour chaque dossier
-- Statuts: en_attente, paye
-- ============================================================================
CREATE TABLE paiements (
    id                      NUMBER         GENERATED ALWAYS AS IDENTITY,
    dossier_id              NUMBER         NOT NULL,
    montant                 NUMBER(10,2)   NOT NULL,
    operateur               VARCHAR2(50),
    numero_telephone        VARCHAR2(20),
    reference               VARCHAR2(100),
    statut                  VARCHAR2(20)   DEFAULT 'en_attente',
    date_paiement           TIMESTAMP      DEFAULT SYSTIMESTAMP,
    --
    CONSTRAINT pk_paiements        PRIMARY KEY (id),
    CONSTRAINT fk_paiement_dossier FOREIGN KEY (dossier_id)
                                   REFERENCES dossiers_cni (id)
                                   ON DELETE CASCADE,
    CONSTRAINT ck_paiement_statut  CHECK (statut IN ('en_attente', 'paye'))
);

CREATE INDEX ix_paiement_dossier ON paiements (dossier_id);

COMMENT ON TABLE paiements IS 'Paiements effectués pour les dossiers CNI';

-- ============================================================================
-- COMMIT ET VÉRIFICATION
-- ============================================================================
COMMIT;

-- Affichage confirmation
SELECT 'Schema CNI créé avec succès !' AS message FROM DUAL;
