# Connexion Google sur APK Android — Guide simple

Ce document explique pourquoi la connexion Google ne marchait pas sur l'APK et ce qui a été modifié.

## 1. Problème

L'app utilisait `signInWithPopup` (Firebase Auth Web) dans `app/src/composables/useAuth.ts`.

Sur une **APK Capacitor (WebView Android)**, le flux popup Google est fragile : popup bloquée, fermeture incorrecte, ou session non renvoyée à la WebView. Résultat : la connexion Google échoue ou ne se termine pas.

## 2. Ce qui a été modifié dans le code

| Fichier | Modification |
|---|---|
| `app/package.json` | Ajout de `@capacitor-firebase/authentication`. |
| `app/capacitor.config.ts` | Ajout de la config `FirebaseAuthentication` avec `providers: ['google.com']`. |
| `app/src/composables/useAuth.ts` | Sur natif Android/iOS : utilise `FirebaseAuthentication.signInWithGoogle()` puis `signInWithCredential` Firebase. Sur web : garde `signInWithPopup`. Ajout de messages d'erreur utiles pour Google Android. |
| `app/android/*` (sync) | Capacitor sync a enregistré le plugin Android natif. |

## 3. Ce qui doit être fait manuellement (obligatoire)

Le code seul ne suffit pas. Il faut configurer Firebase/Android :

### 3.1 Ajouter `google-services.json`

1. Ouvrir Firebase Console > Paramètres du projet > vos applications.
2. Sélectionner l'app Android `mg.itu.cinetracks` (ou en créer une).
3. Télécharger `google-services.json`.
4. Placer le fichier ici :

```text
app/android/app/google-services.json
```

> Ne pas committer de secrets inutiles ; traiter ce fichier selon la politique du projet.

### 3.2 Ajouter les empreintes SHA

Dans Firebase Console > Paramètres du projet > app Android :

- ajouter **SHA-1** et **SHA-256** du certificat de debug ;
- ajouter aussi ceux du certificat release quand tu feras un APK release.

Pour obtenir le SHA debug :

```bash
cd /home/harena/Documents/Mobile/CineTracks/app/android
./gradlew signingReport
```

Ou avec keytool (selon ton keystore debug) :

```bash
keytool -list -v -alias androiddebugkey -keystore ~/.android/debug.keystore -storepass android -keypass android
```

### 3.3 Activer Google dans Firebase Auth

Firebase Console > Authentication > Sign-in method > Google > **Activer**.

### 3.4 Vérifier le package Android

Le package doit correspondre :

```text
mg.itu.cinetracks
```

Il est défini dans `app/capacitor.config.ts` et `app/android/app/build.gradle`.

## 4. Commandes exécutées

```bash
cd /home/harena/Documents/Mobile/CineTracks/app

# Installer le plugin Google natif Capacitor
npm install @capacitor-firebase/authentication --legacy-peer-deps

# Build web
npm run build

# Sync Android
npx cap sync android
```

## 5. Commandes pour rebuild l'APK après config Firebase

Après avoir ajouté `google-services.json` et les SHA dans Firebase :

```bash
cd /home/harena/Documents/Mobile/CineTracks/app
npm run build
npx cap sync android

cd android
JAVA_HOME=/usr/lib/jvm/java-21-openjdk ./gradlew assembleDebug

adb install -r app/build/outputs/apk/debug/app-debug.apk
```

## 6. Vérification

1. Installer l'APK.
2. Ouvrir Connexion > **Continuer avec Google**.
3. Le sélecteur de compte Google natif Android doit s'ouvrir.
4. Après sélection, l'utilisateur doit être connecté dans l'app.

## 7. Dépannage rapide

| Symptôme | Cause probable | Action |
|---|---|---|
| Erreur `Configuration Google Android invalide` / `developer_error` / `10:` | `google-services.json` absent/mauvais, ou SHA manquants | Vérifier `google-services.json`, ajouter SHA-1/SHA-256, rebuild |
| Connexion annulée | Utilisateur a fermé le sélecteur | Réessayer |
| Rien ne se passe | Plugin non sync, APK ancien | `npx cap sync android`, rebuild APK |
| Marche sur web mais pas sur APK | Normal avant ce correctif ; vérifier config native | S'assurer que l'APK contient le nouveau build |

## 8. Remarque

Le flux web continue d'utiliser `signInWithPopup`. Le flux natif Android/iOS utilise maintenant `@capacitor-firebase/authentication`.
