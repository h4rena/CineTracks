# Connexion Google sur APK Android — Guide simple

## Pourquoi ça ne marche pas

La cause la plus fréquente sur APK : **configuration Firebase Android incomplète**. Le code seul ne suffit pas.

Checklist obligatoire :

- [ ] `app/android/app/google-services.json` présent (téléchargé depuis Firebase Console pour `mg.itu.cinetracks`)
- [ ] **SHA-1** et **SHA-256** du certificat debug ajoutés dans Firebase Console
- [ ] Google activé dans Firebase Console > Authentication > Sign-in method
- [ ] APK rebuildé **après** ajout de `google-services.json` / SHA

> **État actuel du repo** : `app/android/app/google-services.json` est **absent**. Tant qu’il manque, la connexion Google Android échouera (`developer_error` / `10:` / config invalide).

## Ce qui a été modifié dans le code

| Fichier | Modification |
|---|---|
| `app/package.json` | Ajout `@capacitor-firebase/authentication`. |
| `app/capacitor.config.ts` | `FirebaseAuthentication.providers=['google.com']`, `skipNativeAuth=true` (le SDK Firebase JS gère la session). |
| `app/src/composables/useAuth.ts` | Sur natif : `FirebaseAuthentication.signInWithGoogle()` puis `signInWithCredential` Firebase JS. Sur web : `signInWithPopup`. Messages d’erreur plus explicites. |
| `app/android/*` | Sync Capacitor plugin natif. |

## Étapes à faire (obligatoire)

### 1. Télécharger `google-services.json`

Firebase Console > Paramètres du projet > Vos applications > Android `mg.itu.cinetracks` > Télécharger `google-services.json`.

Placer ici :

```text
app/android/app/google-services.json
```

### 2. Ajouter les empreintes SHA dans Firebase

Obtenir les SHA du debug keystore :

```bash
keytool -list -v -alias androiddebugkey -keystore ~/.android/debug.keystore -storepass android -keypass android
```

Ou :

```bash
cd /home/harena/Documents/Mobile/CineTracks/app/android
./gradlew signingReport
```

Copier **SHA-1** et **SHA-256** dans Firebase Console > Paramètres du projet > app Android > Empreintes de certificat.

Après ajout des SHA, retélécharger `google-services.json` si Firebase le demande.

### 3. Activer Google

Firebase Console > Authentication > Sign-in method > Google > Activer.

### 4. Rebuild APK

```bash
cd /home/harena/Documents/Mobile/CineTracks/app
npm run build
npx cap sync android
cd android
JAVA_HOME=/usr/lib/jvm/java-21-openjdk ./gradlew assembleDebug
adb install -r app/build/outputs/apk/debug/app-debug.apk
```

## Vérification

1. Installer l’APK.
2. Connexion > **Continuer avec Google**.
3. Le sélecteur de compte Google natif doit s’ouvrir.
4. Après sélection, l’utilisateur est connecté.

## Dépannage

| Symptôme | Cause probable | Action |
|---|---|---|
| `developer_error` / `10:` / config invalide | `google-services.json` manquant/mauvais, SHA manquants | Vérifier fichier, ajouter SHA-1/SHA-256, rebuild |
| Sélecteur ne s’ouvre pas | APK ancien, plugin non sync | rebuild + `cap sync` + reinstall |
| Annulée | utilisateur a fermé le sélecteur | normal |
| Marche web, pas Android | config native manquante | suivre étapes 1-4 |

## Note

- Le package Android doit être `mg.itu.cinetracks`.
- Le keystore **release** aura des SHA différents : les ajouter aussi avant publication.
- Ne pas committer de secrets inutiles; suivre la politique du repo pour `google-services.json`.
