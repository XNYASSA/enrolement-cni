-- ============================================================================
--  AJOUT : table journal_actions
--  Trace toutes les actions des administrateurs (validation, rejet, etc.)
--  -> alimente le "Journal des actions" et l'"Historique des traitements".
--  À exécuter APRÈS schema_cni.sql, dans le même schéma.
-- ============================================================================

BEGIN EXECUTE IMMEDIATE 'DROP TABLE journal_actions CASCADE CONSTRAINTS';
EXCEPTION WHEN OTHERS THEN IF SQLCODE != -942 THEN RAISE; END IF; END;
/

CREATE TABLE journal_actions (
    id                NUMBER         GENERATED ALWAYS AS IDENTITY,
    administrateur_id NUMBER         NOT NULL,
    dossier_id        NUMBER,                       -- peut être NULL (action générale)
    action            VARCHAR2(50)   NOT NULL,      -- ex : valide, rejete, en_verification
    details           VARCHAR2(500),
    date_action       TIMESTAMP      DEFAULT SYSTIMESTAMP NOT NULL,
    --
    CONSTRAINT pk_journal_actions     PRIMARY KEY (id),
    CONSTRAINT fk_journal_admin       FOREIGN KEY (administrateur_id)
                                      REFERENCES administrateurs (id),
    CONSTRAINT fk_journal_dossier     FOREIGN KEY (dossier_id)
                                      REFERENCES dossiers_cni (id)
                                      ON DELETE SET NULL
);

CREATE INDEX ix_journal_admin   ON journal_actions (administrateur_id);
CREATE INDEX ix_journal_dossier ON journal_actions (dossier_id);

COMMENT ON TABLE journal_actions IS 'Historique des actions administratives sur les dossiers';

COMMIT;
