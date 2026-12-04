# Corrections appliquées — CineTracks mobile

Récapitulatif des corrections faites pour que l'application fonctionne
correctement sur téléphone Android : **accès à l'API**, **affichage sous l'encoche**
et **en-tête responsive**.

Pour chaque correction : le symptôme, la cause, le fichier, le code et la
vérification.

---

## 1. « Impossible de joindre l'API » → Mixed Content

### Symptôme

Message d'erreur dans l'app alors que l'API répond en `curl`.

### Cause

Capacitor chargeait l'app en `https://localhost`, mais l'API est en
`http://192.168.88.176:3000`. Chromium bloquait la requête :

```text
Mixed Content: The page at 'https://localhost/...' was loaded over HTTPS,
but requested an insecure resource 'http://192.168.88.176:3000/api/...'.
```

### Correction

Fichier `app/capacitor.config.ts` :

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

L'app charge désormais `http://localhost` : plus de contenu mixte.

### Vérification

```bash
# L'URL de la page chargée doit être http://localhost/...
adb logcat -d | grep -ic "Mixed Content"   # doit afficher 0
```

---

## 2. Trafic HTTP autorisé (cleartext)

Fichier `app/android/app/src/main/AndroidManifest.xml` :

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

Vérification :

```bash
grep usesCleartextTraffic ~/Documents/Mobile/CineTracks/app/android/app/src/main/AndroidManifest.xml
```

> `usesCleartextTraffic` autorise le HTTP. Il ne suffit **pas** à corriger le
> Mixed Content (correction 1) : les deux sont nécessaires.

---

## 3. En-tête sous l'encoche / la barre de statut

### Symptôme

« Ça dépasse tout en haut, on ne voit pas la navbar, les boutons sont coincés. »

### Cause

Les toolbars des pages forçaient `padding: 0.35rem 0 0`, ce qui **écrasait** le
`padding-top` d'Ionic prévu pour la zone sûre (`--ion-safe-area-top`). Le contenu
passait donc sous l'encoche / la barre de statut (40 px sur l'appareil).

### Correction

Sur les 6 pages, le padding haut inclut maintenant la zone sûre :

```css
.toolbar-principale {
  --background: transparent;
  --border-color: transparent;
  --min-height: auto;
  padding: calc(var(--ion-safe-area-top, 0px) + 0.35rem) 0 0;
}
```

Fichiers modifiés :

- `app/src/views/DecouvertePage.vue`
- `app/src/views/AvenirPage.vue`
- `app/src/views/RecherchePage.vue`
- `app/src/views/BibliothequePage.vue`
- `app/src/views/ProfilPage.vue`
- `app/src/views/SocialPage.vue`

### Vérification

Sur l'appareil, l'en-tête doit commencer **sous** la barre de statut :

- `--ion-safe-area-top` ≈ `40px`
- padding haut du toolbar ≈ `45.6px`
- position verticale de `.entete-page` ≈ `46px`

---

## 4. Boutons du logo qui se cognent (en-tête responsive)

### Cause

La barre de marque (logo + boutons) n'avait pas de gestion de rétrécissement.
Sur écran étroit, le texte du logo et les boutons pouvaient se chevaucher.

### Correction

Fichier `app/src/components/EntetePage.vue` :

```css
.barre-marque {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  min-height: 36px;
  min-width: 0;
}

.marque {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  min-width: 0;
  overflow: hidden;
  color: var(--ct-text);
  text-decoration: none;
}

.marque-texte {
  overflow: hidden;
  font-size: 0.82rem;
  font-weight: 800;
  letter-spacing: 0.16em;
  text-overflow: ellipsis;
  text-transform: uppercase;
  color: var(--ct-text);
  white-space: nowrap;
}

.actions {
  display: flex;
  align-items: center;
  flex-shrink: 0;
  max-width: 62%;
}

@media (max-width: 360px) {
  .marque-texte {
    font-size: 0.72rem;
    letter-spacing: 0.1em;
  }
}
```

Résultat : le texte du logo se tronque proprement (`…`) au lieu de pousser les
boutons hors de l'écran.

---

## 5. Barre d'onglets sous la navigation gestuelle

### Cause

La barre du bas utilisait `env(safe-area-inset-bottom)`, qui vaut souvent `0`
dans la WebView Android. Elle passait sous la barre de navigation gestuelle.
De plus, une hauteur mal calculée la rendait trop grande (box-sizing).

### Correction

Fichier `app/src/views/TabsPage.vue` :

```css
.barre-onglets {
  --background: rgba(24, 21, 31, 0.96);
  border-top: 1px solid rgba(255, 255, 255, 0.06);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  height: 64px;
  padding-bottom: var(--ion-safe-area-bottom, 0px);
}
```

- `height: 64px` = hauteur du contenu ;
- `padding-bottom` = zone sûre système (≈ `47px` sur l'appareil) ;
- hauteur totale ≈ `113px`, bien posée en bas.

### Vérification

La barre d'onglets doit se terminer exactement au bas de l'écran, sans être
coupée par la barre de navigation.

---

## 6. URL de l'API côté application

Fichier `app/.env` :

```dotenv
# L'API est sur le PC, pas sur le téléphone
VITE_API_URL=http://192.168.88.176:3000
```

> `localhost` dans l'app désignerait le **téléphone**. Il faut l'IP du PC.
> Alternative USB : `adb reverse tcp:3000 tcp:3000` + `http://localhost:3000`.

Rappel : toute modification de `.env` exige un **rebuild** de l'app.

---

## 7. Android Studio (IPv4 + rendu logiciel)

Fichier `~/.config/Google/AndroidStudio2026.2.2/studio64.vmoptions` :

```text
-Djava.net.preferIPv4Stack=true
-Dskiko.renderApi=SOFTWARE
```

- IPv4 : évite les blocages de téléchargement du SDK / Gradle ;
- rendu logiciel : évite l'écran noir sous Wayland.

---

## 8. Vérifications finales effectuées

| Contrôle | Résultat |
|---|---|
| Page chargée | `http://localhost/tabs/decouverte` |
| `fetch` vers l'API depuis l'app | `200` |
| `Mixed Content` dans logcat | `0` |
| Zone sûre haute | `40px` |
| En-tête positionné | `y ≈ 46px` (sous l'encoche) |
| Barre d'onglets | `y ≈ 801px`, hauteur `113px` |
| Débordement horizontal | aucun (`scrollWidth == clientWidth`) |
| `usesCleartextTraffic` | présent |
| `androidScheme` | `http` |

---

## 9. Conséquence importante : reconnexion

Le passage de `https://localhost` à `http://localhost` **change l'origine** de
l'application. Le stockage local (session Firebase, préférences) y est lié :
la session a donc été réinitialisée.

➡️ **Se reconnecter une fois** avec e-mail / mot de passe.

La connexion Google par popup reste inutilisable dans la WebView Android
(à traiter séparément).

---

## 10. Reconstruire après une correction

À faire après **toute** modification de code, de config ou de `.env` :

```bash
cd ~/Documents/Mobile/CineTracks/app
npm run build
npx cap sync android

cd ~/Documents/Mobile/CineTracks/app/android
JAVA_HOME=/usr/lib/jvm/java-21-openjdk ./gradlew assembleDebug

adb install -r ~/Documents/Mobile/CineTracks/app/android/app/build/outputs/apk/debug/app-debug.apk

adb shell am force-stop mg.nut.cinetracks
adb shell monkey -p mg.nut.cinetracks -c android.intent.category.LAUNCHER 1
```

| Changement | `npm run build` | `npx cap sync android` | Gradle |
|---|:---:|:---:|:---:|
| Code Vue / CSS | ✅ | ✅ | ✅ |
| `.env` | ✅ | ✅ | ✅ |
| `capacitor.config.ts` | ➖ | ✅ | ✅ |
| Plugin Capacitor | ➖ | ✅ | ✅ |
| Code Java natif | ➖ | ➖ | ✅ |

---

## 11. Fichiers modifiés

- `app/capacitor.config.ts` — schéma HTTP
- `app/.env` — IP de l'API
- `app/src/components/EntetePage.vue` — en-tête responsive
- `app/src/views/DecouvertePage.vue`
- `app/src/views/AvenirPage.vue`
- `app/src/views/RecherchePage.vue`
- `app/src/views/BibliothequePage.vue`
- `app/src/views/ProfilPage.vue`
- `app/src/views/SocialPage.vue`
- `app/src/views/TabsPage.vue` — barre du bas + zone sûre
- `app/android/app/src/main/AndroidManifest.xml` — cleartext HTTP
- `app/android/local.properties` — chemin du SDK
- `~/.config/Google/AndroidStudio2026.2.2/studio64.vmoptions` — IPv4 + rendu logiciel
