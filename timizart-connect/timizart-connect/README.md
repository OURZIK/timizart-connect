# Timizart Connect

Application web citoyenne pour les villages de Timizart Nath Djennad : fils des villages, signalements transmis à la mairie, alertes.

**État : prototype.** Les personnes et les contenus sont fictifs. Ne pas ouvrir à de vrais habitants.

## Lancer le prototype

Il faut [Node.js](https://nodejs.org) 22 ou plus récent. Aucun compte ni base à installer.

```bash
npm install
npm run dev
```

Ouvrir http://localhost:3000, puis « Compte » pour choisir une personne fictive. `npm run demo:reset`, application arrêtée, remet les données de départ.

Pour l'essayer sur un téléphone du même réseau Wi-Fi : `npm run build`, puis `npm start`, puis ouvrir `http://<adresse de l'ordinateur>:3000`. La position du téléphone ne marche qu'en HTTPS ; écrire le lieu à la place.

## Vérifier

```bash
npm test          # règles de droits, sur une vraie base PostgreSQL embarquée
npm run typecheck
npm run build
```

## Comment c'est fait

| Dossier | Rôle |
|---|---|
| `supabase/migrations` | Tables, règles RLS et actions sensibles. **À relire en priorité.** |
| `tests/droits.test.ts` | Qui a le droit de faire quoi |
| `lib/db.ts` | Seul accès à la base ; chaque requête s'exécute avec l'identité de l'utilisateur |
| `lib/session.ts` | Identité ; comptes fictifs pour l'instant |
| `app/actions.ts` | Toutes les écritures |
| `db` | Données fictives et compatibilité locale ; à ne jamais charger sur Supabase |

Les droits sont vérifiés dans PostgreSQL, pas dans les écrans. L'auteur d'un signalement n'est lisible par aucun utilisateur, administrateurs compris. Une personne ayant un accès direct à la base peut le voir.

Sans `DATABASE_URL`, l'application utilise une base locale et les comptes fictifs. Avec `DATABASE_URL`, les comptes fictifs sont désactivés et personne ne peut encore se connecter.

## Reste à faire avant le pilote

- Inscription par e-mail (Supabase Auth), mot de passe oublié et suppression du compte
- Envoi réel des e-mails à la mairie : pour l'instant il est simulé, et le statut change sans envoi
- E-mail à l'auteur à la clôture de son signalement
- Écran de gestion des rôles et suspension d'un compte (les règles de rôles existent déjà en base)
- Signalement et retrait des commentaires, comme pour les publications
- CAPTCHA et limites d'envoi contre les abus
- Photos dans un stockage dédié, au lieu de la base
- Mode hors connexion et icônes finales
- Double authentification des administrateurs, sauvegardes et supervision
- Avis juridique (ANPDP, hébergement), charte définitive
- Relecture du code et des règles RLS par une personne compétente
