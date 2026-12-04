# Installer CineTracks sur le téléphone

Guide pour installer l'APK debug sur un téléphone Android (testé sur Xiaomi /
HyperOS 1.0, Android 14) branché en USB.

> Paquet de l'application : `mg.nut.cinetracks`

---

## 1. Préparer le téléphone

### 1.1 Activer les options développeur

1. **Paramètres > À propos du téléphone**.
2. Taper **7 fois** sur **Version de HyperOS** (ou **Numéro de build**).
3. Un message « Vous êtes maintenant développeur » apparaît.

### 1.2 Activer le débogage USB

1. **Paramètres > Paramètres supplémentaires > Options pour les développeurs**.
2. Activer **Débogage USB**.
3. Activer aussi **Installer via USB** (indispensable sur Xiaomi).
4. Si l'installation échoue : désactiver **Optimisation MIUI** puis redémarrer.

### 1.3 Brancher le téléphone

1. Brancher le câble USB.
2. Sur le téléphone, choisir le mode **Transfert de fichiers (MTP)**.
3. Accepter le message **« Autoriser le débogage USB ? »**.
4. Cocher **« Toujours autoriser depuis cet ordinateur »**.

---

## 2. Vérifier la connexion

```bash
adb devices
```

Résultat attendu :

```text
List of devices attached
MIUIXT688	device
```

- `unauthorized` → accepter le message sur le téléphone.
- Liste vide → changer de câble / de port USB, réactiver le débogage USB.

```bash
# Redémarrer le service si besoin
adb kill-server
adb start-server
adb devices
```

---

## 3. Construire l'APK

```bash
cd ~/Documents/Mobile/CineTracks/app
npm run build
npx cap sync android

cd ~/Documents/Mobile/CineTracks/app/android
JAVA_HOME=/usr/lib/jvm/java-21-openjdk ./gradlew assembleDebug
```

APK produit :

```text
~/Documents/Mobile/CineTracks/app/android/app/build/outputs/apk/debug/app-debug.apk
```

---

## 4. Installer l'APK

```bash
adb install -r ~/Documents/Mobile/CineTracks/app/android/app/build/outputs/apk/debug/app-debug.apk
```

Résultat attendu :

```text
Performing Streamed Install
Success
```

`-r` = réinstaller en conservant les données existantes.

---

## 5. Lancer l'application

```bash
adb shell am force-stop mg.nut.cinetracks
adb shell monkey -p mg.nut.cinetracks -c android.intent.category.LAUNCHER 1
```

Ou simplement toucher l'icône **CineTracks** sur le téléphone.

---

## 6. Si `INSTALL_FAILED_USER_RESTRICTED`

C'est un blocage classique de Xiaomi / MIUI.

### Solution 1 — autoriser l'installation par USB

1. **Options pour les développeurs**.
2. Activer **Installer via USB**.
3. Désactiver **Optimisation MIUI**.
4. Redémarrer le téléphone, puis réessayer :

```bash
adb install -r ~/Documents/Mobile/CineTracks/app/android/app/build/outputs/apk/debug/app-debug.apk
```

### Solution 2 — copier l'APK et l'installer à la main

```bash
adb push ~/Documents/Mobile/CineTracks/app/android/app/build/outputs/apk/debug/app-debug.apk /sdcard/Download/
```

Puis sur le téléphone :

1. Ouvrir **Fichiers** (ou **Gestionnaire de fichiers**).
2. Aller dans **Téléchargements**.
3. Toucher `app-debug.apk`.
4. Autoriser **« Installer des applications inconnues »** pour l'application
   Fichiers.
5. Installer.

> Pour mettre à jour : réinstaller par-dessus (les données sont conservées),
> ou désinstaller d'abord (les données locales sont perdues).

---

## 7. Voir les logs de l'application

```bash
# Vider les logs
adb logcat -c

# Relancer
adb shell am force-stop mg.nut.cinetracks
adb shell monkey -p mg.nut.cinetracks -c android.intent.category.LAUNCHER 1

# Suivre
adb logcat | grep -iE "Mixed Content|net::ERR_|cleartext|cinetracks"
```

Arrêter le suivi avec `Ctrl+C`.

---

## 8. Faire une capture d'écran

```bash
mkdir -p /tmp/opencode
adb exec-out screencap -p > /tmp/opencode/ecran-cinetracks.png
```

---

## 9. Désinstaller / réinstaller proprement

```bash
# Désinstaller
adb uninstall mg.nut.cinetracks

# Réinstaller
adb install -r ~/Documents/Mobile/CineTracks/app/android/app/build/outputs/apk/debug/app-debug.apk
```

---

## 10. Débogage sans câble (Wi-Fi ADB)

```bash
# 1) Brancher en USB, puis
adb tcpip 5555

# 2) Débrancher, puis (IP du téléphone)
adb connect 192.168.88.174:5555

# Vérifier
adb devices
```

Pour revenir en USB :

```bash
adb usb
```

> Le téléphone et le PC doivent être sur le même Wi-Fi.

---

## 11. Le téléphone doit joindre l'API

L'application a besoin de l'API qui tourne sur le PC (port 3000). Vérifier :

```bash
# Sur le PC : API démarrée
cd ~/Documents/Mobile/CineTracks/api
npm run dev
```

```bash
# IP du PC
ip route get 1.1.1.1 | awk '{print $7; exit}'
```

```bash
# Depuis le téléphone
adb shell ping -c 2 192.168.88.176
```

Si le ping échoue, voir `docs/api-depannage-cinet.md`.

> Alternative USB sans Wi-Fi :
> ```bash
> adb reverse tcp:3000 tcp:3000
> ```
> puis mettre `VITE_API_URL=http://localhost:3000` dans `app/.env` et reconstruire.

---

## 12. Résumé ultra-court

```bash
# 1) Téléphone : débogage USB + installer via USB activés
adb devices

# 2) Construire
cd ~/Documents/Mobile/CineTracks/app
npm run build
npx cap sync android
cd android
JAVA_HOME=/usr/lib/jvm/java-21-openjdk ./gradlew assembleDebug

# 3) Installer et lancer
adb install -r ~/Documents/Mobile/CineTracks/app/android/app/build/outputs/apk/debug/app-debug.apk
adb shell am force-stop mg.nut.cinetracks
adb shell monkey -p mg.nut.cinetracks -c android.intent.category.LAUNCHER 1
```

---

## 13. Problèmes fréquents

| Symptôme | Cause | Solution |
|---|---|---|
| `adb devices` vide | Câble/port/mode USB | Changer câble, mode MTP, réactiver débogage |
| `unauthorized` | Autorisation non acceptée | Accepter le message sur le téléphone |
| `INSTALL_FAILED_USER_RESTRICTED` | Restriction Xiaomi | « Installer via USB » + désactiver optimisation MIUI |
| `INSTALL_FAILED_UPDATE_INCOMPATIBLE` | Signature différente | `adb uninstall mg.nut.cinetracks` puis réinstaller |
| App installée mais ancienne version | APK pas reconstruit | Refaire la section 3 |
| « impossible de joindre l'API » | API arrêtée / mauvaise IP | Voir `docs/api-depannage-cinet.md` |
