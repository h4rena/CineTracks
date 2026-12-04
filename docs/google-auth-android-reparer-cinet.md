# Google Sign-In Android (APK) — réparer simplement

## Symptôme
- Sur le web: OK.
- Sur l’APK Android: connexion Google échoue (ou `developer_error`, `10:`, ou “config invalide”).

## Cause fréquente
Configuration Firebase Android incomplète (le code peut être correct, mais Firebase/Android ne l’est pas).

## Checklist rapide (obligatoire)

1. **`google-services.json` présent**
   - Fichier: `app/android/app/google-services.json`
   - Doit correspondre à l’app Android `mg.nut.cinetracks` (Firebase Console).

2. **SHA-1 et SHA-256 ajoutés dans Firebase**
   - Firebase Console > Paramètres du projet > app Android > Empreintes de certificat.
   - Commande debug:
     ```bash
     keytool -list -v -alias androiddebugkey -keystore ~/.android/debug.keystore -storepass android -keypass android
     ```
   - Après ajout, **retélécharger** `google-services.json` et le remettre dans `app/android/app/`.

3. **Google activé**
   - Firebase Console > Authentication > Sign-in method > Google = Activé.

4. **Rebuild après changements**
   ```bash
   cd /home/harena/Documents/Mobile/CineTracks/app
   npm run build
   npx cap sync android
   cd android
   JAVA_HOME=/usr/lib/jvm/java-21-openjdk ./gradlew assembleDebug
   adb install -r app/build/outputs/apk/debug/app-debug.apk
   ```

## Vérif rapide du `google-services.json`
- `client[0].client_info.android_client_info.package_name` doit être `mg.nut.cinetracks`.
- Si **aucun** `oauth_client` de type Android (type 1) n’apparaît, c’est souvent que les SHA ne sont pas enregistrés → ajoute les SHA puis retélécharge le JSON.

## Si ça marche encore pas
- Désinstaller l’APK et réinstaller (cache).
- Vérifier que tu testes un APK **rebuildé après** avoir mis le bon `google-services.json`.
- Regarder le message d’erreur affiché dans l’app (il indique souvent “config Google Android invalide…”).

## Notes
- Le package Android actuel est `mg.nut.cinetracks`.
- Pour une release, ajouter aussi les SHA du keystore release dans Firebase.