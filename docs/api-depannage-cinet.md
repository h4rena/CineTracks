# API CineTracks — réglage et dépannage

Ce document explique **pourquoi l'API ne répondait pas depuis le téléphone** et
comment la configurer correctement. Il contient les commandes complètes.

> Règle d'or : sur le téléphone, `localhost` = **le téléphone lui-même**, pas le PC.
> Il faut donc utiliser l'adresse IP du PC sur le réseau Wi-Fi.

---

## 1. Comment fonctionne l'API

```text
Téléphone (WebView)
   │  http://<IP_DU_PC>:3000/api/...
   ▼
API Express (PC, port 3000)
   │  (clé TMDB côté serveur)
   ▼
TMDB
```

L'application n'appelle **jamais** TMDB directement : elle appelle l'API du PC,
qui garde la clé `TMDB_API_KEY`.

---

## 2. Configuration de l'API (dossier `api/`)

Fichier `~/Documents/Mobile/CineTracks/api/.env` :

```bash
cd ~/Documents/Mobile/CineTracks/api
nano .env
```

Contenu attendu :

```dotenv
TMDB_API_KEY=ta_cle_tmdb
PORT=3000
CORS_ORIGIN=*
```

Points importants :

| Variable | Rôle | Valeur utilisée |
|---|---|---|
| `TMDB_API_KEY` | Clé TMDB (jamais exposée à l'app) | ta clé |
| `PORT` | Port d'écoute | `3000` |
| `CORS_ORIGIN` | Origines autorisées | `*` en développement |

---

## 3. Démarrer l'API

```bash
cd ~/Documents/Mobile/CineTracks/api
npm install
npm run dev
```

Sortie attendue :

```text
CineTracks API démarrée sur http://localhost:3000
Santé : http://localhost:3000/api/health
```

> Laisser ce terminal ouvert : l'API doit tourner pendant l'utilisation de l'app.

---

## 4. Vérifier que l'API répond

### 4.1 En local (sur le PC)

```bash
curl http://localhost:3000/api/health
```

Réponse attendue : `200` / du JSON.

### 4.2 Depuis le réseau (comme le téléphone)

Trouver l'IP du PC :

```bash
ip route get 1.1.1.1 | awk '{print $7; exit}'
```

Exemple de résultat : `192.168.88.176`.

Tester :

```bash
IP=$(ip route get 1.1.1.1 | awk '{print $7; exit}')
curl "http://$IP:3000/api/health"
```

Si `localhost` fonctionne mais pas l'IP, voir la section 8 (pare-feu / interface).

---

## 5. Configurer l'application pour joindre l'API

Fichier `~/Documents/Mobile/CineTracks/app/.env` :

```bash
cd ~/Documents/Mobile/CineTracks/app
nano .env
```

```dotenv
# IMPORTANT : mettre l'IP DU PC, pas localhost
VITE_API_URL=http://192.168.88.176:3000
```

Automatiser avec l'IP courante :

```bash
cd ~/Documents/Mobile/CineTracks/app
IP=$(ip route get 1.1.1.1 | awk '{print $7; exit}')
sed -i "s|^VITE_API_URL=.*|VITE_API_URL=http://$IP:3000|" .env
grep VITE_API_URL .env
```

> `VITE_*` est **compilé** dans l'application. Après toute modification de
> `.env`, il faut refaire `npm run build` puis `npx cap sync android`.

---

## 6. Le vrai problème rencontré : « Mixed Content »

### 6.1 Symptôme

L'app affichait « impossible de joindre l'API CineTracks », alors que :

- l'API tournait (`curl` → `200`) ;
- le téléphone joignait le PC (`ping` OK) ;
- la bonne URL était dans l'APK.

### 6.2 Cause

Par défaut, Capacitor charge l'application en **`https://localhost`**, mais l'API
est en **`http://192.168.88.176:3000`**. Le moteur Chromium bloque alors la
requête :

```text
Mixed Content: The page at 'https://localhost/...' was loaded over HTTPS,
but requested an insecure resource 'http://192.168.88.176:3000/api/...'.
This request has been blocked; the content must be served over HTTPS.
```

`usesCleartextTraffic` **ne corrige pas** ce cas : c'est une règle du navigateur
(contenu mixte), pas du système Android.

### 6.3 Correction

Fichier `~/Documents/Mobile/CineTracks/app/capacitor.config.ts` :

```ts
import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'mg.nut.cinetracks',
  appName: 'CineTracks',
  webDir: 'dist',
  server: {
    androidScheme: 'http',
  },
};

export default config;
```

L'app est désormais chargée en `http://localhost` : plus de contenu mixte avec
une API HTTP.

> ⚠️ Changer de schéma change l'origine de l'app. La session Firebase locale est
> perdue : **il faut se reconnecter une fois** (e-mail / mot de passe).

### 6.4 Alternative (déconseillée)

Garder `https` et activer `CapacitorHttp` :

```ts
plugins: { CapacitorHttp: { enabled: true } },
```

Cela fait passer **tous** les `fetch` par le natif, ce qui peut perturber
Firebase. À réserver aux cas où le schéma `http` pose problème.

---

## 7. Autoriser le trafic HTTP clair (cleartext)

En plus du schéma, Android doit autoriser le HTTP non chiffré.

Fichier `~/Documents/Mobile/CineTracks/app/android/app/src/main/AndroidManifest.xml` :

```xml
<application
    android:allowBackup="true"
    android:icon="@mipmap/ic_launcher"
    android:label="@string/app_name"
    android:roundIcon="@mipmap/ic_launcher_round"
    android:supportsRtl="true"
    android:theme="@style/AppTheme"
    android:usesCleartextTraffic="true">
```

Vérifier :

```bash
grep usesCleartextTraffic ~/Documents/Mobile/CineTracks/app/android/app/src/main/AndroidManifest.xml
```

---

## 8. Le téléphone ne joint toujours pas l'API

### 8.1 Même réseau Wi-Fi

Le PC et le téléphone doivent être sur **le même réseau** (ex. `HARENA_5G`).

```bash
# IP du PC
ip -4 addr show | grep -oE "inet [0-9.]+" | grep -v 127.0.0.1
```

```bash
# Depuis le téléphone (via adb)
adb shell ping -c 2 192.168.88.176
```

### 8.2 Pare-feu

```bash
# Vérifier
systemctl is-active firewalld
systemctl is-active ufw
```

S'ils sont actifs, ouvrir le port 3000 :

```bash
# ufw
sudo ufw allow 3000/tcp

# firewalld
sudo firewall-cmd --add-port=3000/tcp --permanent
sudo firewall-cmd --reload
```

> Sur la machine de référence, les deux pare-feu étaient **inactifs**.

### 8.3 L'API écoute sur toutes les interfaces

Le serveur utilise `app.listen(port)` : il écoute sur toutes les interfaces.
Tester l'IP du PC (section 4.2) suffit à le confirmer.

---

## 9. Alternative sans Wi-Fi : `adb reverse` (USB)

Si le téléphone ne peut pas joindre le PC par le réseau, on peut passer par USB :

```bash
adb reverse tcp:3000 tcp:3000
```

Puis dans `app/.env` :

```dotenv
VITE_API_URL=http://localhost:3000
```

Reconstruire (section 10). Ici, `localhost:3000` sur le téléphone est redirigé
vers le port 3000 du PC.

> `adb reverse` doit être refait après chaque reconnexion USB, et l'API doit
> tourner sur le PC.

---

## 10. Reconstruire après un changement de config

```bash
cd ~/Documents/Mobile/CineTracks/app
npm run build
npx cap sync android

cd ~/Documents/Mobile/CineTracks/app/android
JAVA_HOME=/usr/lib/jvm/java-21-openjdk ./gradlew assembleDebug

adb install -r ~/Documents/Mobile/CineTracks/app/android/app/build/outputs/apk/debug/app-debug.apk
```

> `npm run build` est nécessaire après un changement de `.env` ou de code web.
> `npx cap sync android` est nécessaire après un changement de
> `capacitor.config.ts` ou de plugin.

---

## 11. Lire les erreurs dans les logs

```bash
# Vider les logs
adb logcat -c

# Relancer l'app
adb shell am force-stop mg.nut.cinetracks
adb shell monkey -p mg.nut.cinetracks -c android.intent.category.LAUNCHER 1

# Suivre les logs
adb logcat | grep -iE "Mixed Content|net::ERR_|cleartext|CineTracks"
```

- `Mixed Content` → section 6 (`androidScheme: 'http'`).
- `ERR_CLEARTEXT_NOT_PERMITTED` → section 7.
- `ERR_CONNECTION_REFUSED` → API arrêtée ou mauvaise IP/port.
- `ERR_NAME_NOT_RESOLVED` → mauvaise URL.

---

## 12. Vérifier l'URL réellement embarquée dans l'APK

```bash
cd ~/Documents/Mobile/CineTracks/app
grep -ro "http://[0-9.]*:3000" dist | head
```

```bash
grep -o '"androidScheme": *"[^"]*"' \
  ~/Documents/Mobile/CineTracks/app/android/app/src/main/assets/capacitor.config.json
```

Résultat attendu : l'IP du PC et `"androidScheme": "http"`.

---

## 13. Problèmes fréquents

| Symptôme | Cause | Solution |
|---|---|---|
| « impossible de joindre l'API » | API arrêtée | `cd api && npm run dev` |
| `Mixed Content` dans logcat | App en `https://localhost` | `androidScheme: 'http'` |
| `ERR_CLEARTEXT_NOT_PERMITTED` | HTTP non autorisé | `usesCleartextTraffic="true"` |
| L'app vise `localhost` | `VITE_API_URL` = localhost | Mettre l'IP du PC, ou `adb reverse` |
| Ancienne URL après modif `.env` | Pas reconstruit | `npm run build` + `npx cap sync` |
| `401` / `500` côté API | Clé TMDB absente/invalide | Corriger `TMDB_API_KEY` |
| PC joignable en ping, API non | Pare-feu | Ouvrir le port 3000 |
| Marche sur PC, pas sur téléphone | Réseaux différents | Même Wi-Fi, ou `adb reverse` |
