-- VILLES
INSERT INTO villes (id, nom) VALUES (1, 'Region du Centre');
INSERT INTO villes (id, nom) VALUES (3, 'Region de l Ouest');
INSERT INTO villes (id, nom) VALUES (4, 'Region du Nord-Ouest');
INSERT INTO villes (id, nom) VALUES (5, 'Region du Sud-Ouest');
INSERT INTO villes (id, nom) VALUES (6, 'Region du Nord');
INSERT INTO villes (id, nom) VALUES (7, 'Region de l Adamaoua');
INSERT INTO villes (id, nom) VALUES (8, 'Region de l Est');
INSERT INTO villes (id, nom) VALUES (9, 'Region du Sud');
INSERT INTO villes (id, nom) VALUES (10, 'Region de l Extreme-Nord');
COMMIT;

-- CENTRES
INSERT INTO centres_retrait (id, nom, ville_id) VALUES (101, 'Centre de Yaounde 1', 1);
INSERT INTO centres_retrait (id, nom, ville_id) VALUES (102, 'Centre de Yaounde 2', 1);
INSERT INTO centres_retrait (id, nom, ville_id) VALUES (104, 'Centre de Douala 1', 2);
INSERT INTO centres_retrait (id, nom, ville_id) VALUES (105, 'Centre de Douala 2', 2);
INSERT INTO centres_retrait (id, nom, ville_id) VALUES (108, 'Centre de Bafoussam', 3);
INSERT INTO centres_retrait (id, nom, ville_id) VALUES (109, 'Centre de Dschang', 3);
INSERT INTO centres_retrait (id, nom, ville_id) VALUES (111, 'Centre de Bamenda', 4);
INSERT INTO centres_retrait (id, nom, ville_id) VALUES (113, 'Centre de Buea', 5);
INSERT INTO centres_retrait (id, nom, ville_id) VALUES (115, 'Centre de Garoua', 6);
INSERT INTO centres_retrait (id, nom, ville_id) VALUES (117, 'Centre de Ngaoundere', 7);
INSERT INTO centres_retrait (id, nom, ville_id) VALUES (119, 'Centre de Bertoua', 8);
INSERT INTO centres_retrait (id, nom, ville_id) VALUES (121, 'Centre de Ebolowa', 9);
INSERT INTO centres_retrait (id, nom, ville_id) VALUES (123, 'Centre de Maroua', 10);
COMMIT;

-- COMMISSARIATS
INSERT INTO commissariats (id, nom, centre_id) VALUES (201, 'Commissariat Yaounde 1', 101);
INSERT INTO commissariats (id, nom, centre_id) VALUES (202, 'Commissariat Yaounde 2', 102);
INSERT INTO commissariats (id, nom, centre_id) VALUES (206, 'Commissariat Douala 1', 104);
INSERT INTO commissariats (id, nom, centre_id) VALUES (207, 'Commissariat Douala 2', 105);
INSERT INTO commissariats (id, nom, centre_id) VALUES (212, 'Commissariat Bafoussam', 108);
INSERT INTO commissariats (id, nom, centre_id) VALUES (214, 'Commissariat Dschang', 109);
INSERT INTO commissariats (id, nom, centre_id) VALUES (216, 'Commissariat Bamenda', 111);
INSERT INTO commissariats (id, nom, centre_id) VALUES (219, 'Commissariat Buea', 113);
INSERT INTO commissariats (id, nom, centre_id) VALUES (222, 'Commissariat Garoua', 115);
INSERT INTO commissariats (id, nom, centre_id) VALUES (225, 'Commissariat Ngaoundere', 117);
INSERT INTO commissariats (id, nom, centre_id) VALUES (227, 'Commissariat Bertoua', 119);
INSERT INTO commissariats (id, nom, centre_id) VALUES (229, 'Commissariat Ebolowa', 121);
INSERT INTO commissariats (id, nom, centre_id) VALUES (231, 'Commissariat Maroua', 123);
COMMIT;

SELECT COUNT(*) AS total_villes FROM villes;
SELECT COUNT(*) AS total_centres FROM centres_retrait;
SELECT COUNT(*) AS total_commissariats FROM commissariats;
SELECT 'Donnees Cameroun inserees!' AS message FROM DUAL;
