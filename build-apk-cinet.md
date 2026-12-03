# Transformer le projet CineT en APK Android

Projet : Vue + Vite + Capacitor + Firebase (dossier `app/`).

## 1. Prérequis

- Node.js et npm
- Android Studio (inclut le SDK Android et un JDK)
- `app/.env` rempli (variables `VITE_FIREBASE_*`)
- `google-services.json` dans `android/app/` (si connexion Google)

## 2. Construire le site web

```bash
cd app
npm install
npm run build
```

## 3. Ajouter la plateforme Android (une seule fois)

```bash
npm install @capacitor/android
npx cap add android
```

## 4. Synchroniser

À refaire après chaque modification du code ou d'un plugin :

```bash
npm run build
npx cap sync android
```

## 5. APK de test (debug)

Option A, Android Studio :

1. `npx cap open android`
2. Attendre la fin de la synchronisation Gradle.
3. Menu **Build > Build Bundle(s) / APK(s) > Build APK(s)**.
4. Cliquer sur **locate** dans la notification.

Option B, ligne de commande :

```bash
cd android
./gradlew assembleDebug
```

Fichier produit : `android/app/build/outputs/apk/debug/app-debug.apk`

## 6. APK de release (signé)

1. Dans Android Studio : **Build > Generate Signed Bundle / APK**.
2. Choisir **APK**.
3. Créer un keystore (**Create new...**) ou choisir un keystore existant.
4. Choisir la variante **release**, puis **Finish**.

Fichier produit : `android/app/release/app-release.apk` (ou `android/app/build/outputs/apk/release/`).

Pour le Play Store, choisir **Android App Bundle** (.aab).

## 7. Installer sur le téléphone

```bash
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
```

Ou copier l'APK sur le téléphone et l'ouvrir (autoriser les sources inconnues).

## 8. Connexion Google (rappel)

- Activer Google dans Firebase : Authentication > Sign-in method.
- Ajouter le SHA-1 dans Project settings > app Android :

```bash
cd android
./gradlew signingReport
```

- Après publication sur le Play Store, ajouter aussi le SHA-1 de la page **App signing** de la Play Console, puis re-télécharger `google-services.json`.

## 9. Problèmes fréquents

| Problème | Solution |
|---|---|
| « App not installed » | L'APK de release n'est pas signé : utiliser Generate Signed Bundle / APK |
| `DEVELOPER_ERROR` Google | SHA-1 manquant ou Google non activé dans Firebase |
| Variables `.env` vides | Redémarrer et relancer `npm run build` avant `cap sync` |
| Changements non visibles | Refaire `npm run build` puis `npx cap sync android` |

## 10. Sécurité

- Ajouter `.env` au `.gitignore`.
- Sauvegarder le keystore et ses mots de passe : sans eux, plus de mises à jour possibles.
- Vérifier les règles Firestore (chaque utilisateur accède à `users/{uid}/...`).
