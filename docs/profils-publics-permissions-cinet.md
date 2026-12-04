# Profils publics & permissions Firestore

## Ce qui a été ajouté

- Clic sur la **photo/nom d’un auteur** dans les avis (Social + commentaires détail film/série) ouvre un modal de **profil public**.
- Le profil public affiche : pseudo, avatar, bio, genre préféré, et films **favoris / vus / à voir**.

## Pourquoi “Missing or insufficient permissions”

La consultation du profil d’un autre utilisateur lit :
- `profils/{uid}` (profil public)
- `users/{uid}/films/*` (bibliothèque publique pour afficher “aimé/vu”)

Si Firestore refuse la lecture, l’app affiche une erreur. Causes fréquentes :

1. **Règles Firestore pas déployées** (le repo a les règles, mais Firebase utilise encore les anciennes).
2. Règles modifiées dans la console et divergentes du repo.

## Règles attendues (repo)

Dans `firestore.rules` :
- `match /profils/{userId} { allow read: if true; ... }`
- `match /users/{userId}/films/{filmId} { allow read: if true; allow write: if estProprietaire(userId); }`

## Déployer les règles

```bash
cd /home/harena/Documents/Mobile/CineTracks
firebase deploy --only firestore:rules
```

Vérifie aussi que tu es sur le bon projet Firebase (`firebase use` / `.firebaserc`).

## Note confidentialité

Rendre `users/*/films` lisible publiquement expose les films/favoris/statuts des utilisateurs à toute personne pouvant lire Firestore. C’est nécessaire pour “voir ce qu’il a aimé”, mais à valider selon ta politique.
