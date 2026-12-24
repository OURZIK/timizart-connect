-- Données FICTIVES pour la démonstration. Ne jamais charger en production.
insert into villages (nom) values ('Ibdache'), ('Village des Oliviers');
insert into profiles (id, prenom) values
 ('00000000-0000-4000-8000-000000000001', 'Dyhia'), ('00000000-0000-4000-8000-000000000002', 'Lounis'),
 ('00000000-0000-4000-8000-000000000003', 'Karim'), ('00000000-0000-4000-8000-000000000004', 'Nadia'),
 ('00000000-0000-4000-8000-000000000005', 'Samir'), ('00000000-0000-4000-8000-000000000006', 'Yanis');
insert into memberships (user_id, village_id, lien, statut) values
 ('00000000-0000-4000-8000-000000000001', 1, 'RESIDENT', 'VERIFIED'), ('00000000-0000-4000-8000-000000000002', 1, 'RESIDENT', 'VERIFIED'),
 ('00000000-0000-4000-8000-000000000003', 1, 'DIASPORA', 'VERIFIED'), ('00000000-0000-4000-8000-000000000004', 1, 'RESIDENT', 'PENDING'),
 ('00000000-0000-4000-8000-000000000006', 2, 'RESIDENT', 'VERIFIED');
insert into user_roles values ('00000000-0000-4000-8000-000000000002', 'ADMIN_VILLAGE', 1), ('00000000-0000-4000-8000-000000000005', 'ADMIN_COMMUNE', null);
insert into posts (author_id, village_id, categorie, texte, cree_le) values
 ('00000000-0000-4000-8000-000000000003', 1, 'ACTUALITE', 'La récolte des olives a commencé, bon courage à tous.', now() - interval '1 day'),
 ('00000000-0000-4000-8000-000000000002', 1, 'EVENEMENT', 'Nettoyage de la fontaine samedi à 9 h. Venez avec des gants !', now() - interval '3 hours'),
 ('00000000-0000-4000-8000-000000000006', 2, 'ANNONCE', 'Cours de soutien en mathématiques, deux places libres.', now() - interval '5 hours'),
 ('00000000-0000-4000-8000-000000000005', null, 'ANNONCE', 'Tournoi de football entre villages : inscrivez votre équipe avant vendredi.', now() - interval '2 hours');
insert into comments (post_id, author_id, texte) values (2, '00000000-0000-4000-8000-000000000001', 'Je viens avec mes deux frères.');
insert into reactions values (1, '00000000-0000-4000-8000-000000000001'), (2, '00000000-0000-4000-8000-000000000001'), (2, '00000000-0000-4000-8000-000000000003');
insert into reports (author_id, village_id, categorie, lieu, commentaire, statut, transmis_le, clos_le, cree_le) values
 ('00000000-0000-4000-8000-000000000001', 1, 'ROUTE', 'Virage après la fontaine', '', 'RESOLU', now() - interval '12 days', now() - interval '2 days', now() - interval '14 days'),
 ('00000000-0000-4000-8000-000000000003', 1, 'DECHETS', 'Entrée du village', '', 'EN_COURS', now() - interval '3 days', null, now() - interval '4 days'),
 ('00000000-0000-4000-8000-000000000001', 1, 'ECLAIRAGE', 'Chemin de l’école', 'Le lampadaire ne s’allume plus.', 'RECU', null, null, now() - interval '1 day');
insert into alerts (author_id, village_id, message, fin) values ('00000000-0000-4000-8000-000000000002', 1, 'Coupure d’eau prévue demain matin', now() + interval '2 days');
