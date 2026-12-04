# Améliorations : taille APK, anonyme, badge réseau, profils publics

## Ce qui a été fait

### 1. Badge en ligne / hors ligne
- `app/src/components/BadgeReseau.vue` : couleurs plus visibles.
  - **En ligne** : vert (`#22c55e`)
  - **Hors ligne** : orange (`#f97316`)

### 2. Connexion anonyme + profil anonyme
- `app/src/composables/useAuth.ts` : ajout `connexionAnonyme()` (`signInAnonymously` Firebase) et `estAnonyme`.
- `app/src/views/ConnexionPage.vue` et `InscriptionPage.vue` : bouton **Continuer en mode anonyme**.
- `app/src/types/profil.ts` : `profilParDefaut(..., anonyme)` crée un profil Invité (`👤`, bio anonyme).
- `app/src/composables/useProfil.ts` : création/synchronisation du profil anonyme dans Firestore (doc `profils/{uid}`).

> Important : activer **Anonymous** dans Firebase Console > Authentication > Sign-in method.

### 3. Voir le profil d’un membre (films aimés / vus)
- `app/src/views/SocialPage.vue` : clic sur un membre ouvre un modal profil.
- `app/src/services/profilFirestore.ts` : `lireProfilPublic(uid)`.
- `app/src/services/bibliothequeFirestore.ts` : `lireBibliothequePublique(uid)`.
- `firestore.rules` : lecture publique autorisée pour `users/{userId}/films` et `suivis` (écriture toujours propriétaire). **À redéployer** :
  ```bash
  firebase deploy --only firestore:rules
  ```

### 4. Taille APK / build
- `app/vite.config.ts` : suppression de `@vitejs/plugin-legacy`, cible `es2020`. Gain : plus de bundle legacy (~2 Mo JS en moins dans `dist`).
- `app/package.json` : désinstallé `@vitejs/plugin-legacy` et `terser`.
- `app/android/app/build.gradle` : `release` active `minifyEnabled true` + `shrinkResources true` + `proguard-android-optimize.txt`.

**Résultat** : le build web ne génère plus le chunk legacy. L’APK **debug** reste gros (natives libs, debug symbols). Pour une vraie réduction, construire un APK/AAB **release** signé.

## Connexion Google (rappel fix)

Le code a été corrigé pour utiliser `@capacitor-firebase/authentication` en natif. Mais Google ne marchera sur APK que si :

1. `app/android/app/google-services.json` est présent (Firebase Console > app Android `mg.nut.cinetracks`).
2. SHA-1 et SHA-256 debug/release ajoutés dans Firebase Console.
3. Google activé dans Firebase Authentication.
4. Rebuild APK après config.

Voir `docs/connexion-google-android-cinet.md`.

## Commandes utiles

```bash
# Build web
cd /home/harena/Documents/Mobile/CineTracks/app
npm run build
npx cap sync android

# APK debug
cd android
JAVA_HOME=/usr/lib/jvm/java-21-openjdk ./gradlew assembleDebug
adb install -r app/build/outputs/apk/debug/app-debug.apk

# APK release (réduction taille, nécessite signature pour distribution)
JAVA_HOME=/usr/lib/jvm/java-21-openjdk ./gradlew assembleRelease

# Firestore rules
cd /home/harena/Documents/Mobile/CineTracks
firebase deploy --only firestore:rules
```

## Limites / notes

- **APK debug** : toujours volumineux ; mesurer la taille sur `assembleRelease`.
- **Profils publics** : les films/suivis deviennent lisibles publiquement via Firestore rules. C’est voulu pour “voir ce qu’il a aimé”, mais à valider selon ta politique de confidentialité.
- **Connexion anonyme** : activer Anonymous Auth dans Firebase. Les comptes anonymes peuvent être perdus si l’utilisateur désinstalle/efface les données avant liaison de compte.
- **Google APK** : nécessite `google-services.json` + SHA; sans eux, erreur `developer_error/10:`.