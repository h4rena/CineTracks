# Configurer Android Studio — CineTracks

Ce document reprend **exactement** la configuration utilisée pour faire tourner
CineTracks sur Android depuis Arch Linux. Tout est en lignes de commande, pour
être reproductible.

> Projet : `~/Documents/Mobile/CineTracks`
> Dossier app : `~/Documents/Mobile/CineTracks/app`
> Dossier Android généré : `~/Documents/Mobile/CineTracks/app/android`

---

## 1. Installer Android Studio

Sur Arch Linux :

```bash
yay -S android-studio
```

Android Studio est installé dans `/opt/android-studio`.

---

## 2. Installer le SDK Android **sans** le SDK Manager graphique

Le SDK Manager graphique se bloquait à cause d'IPv6. On installe donc le SDK
avec les **command-line tools**, en forçant IPv4.

### 2.1 Créer les dossiers

```bash
mkdir -p ~/Android/Sdk/cmdline-tools
mkdir -p ~/Downloads/android-sdk
```

### 2.2 Télécharger les command-line tools

Télécharger le zip « Command line tools only » pour Linux depuis :

<https://developer.android.com/studio#command-line-tools-only>

Puis décompresser (adapter le nom du fichier téléchargé) :

```bash
cd ~/Downloads/android-sdk
unzip commandlinetools-linux-*.zip -d ~/Downloads/android-sdk/tmp
mv ~/Downloads/android-sdk/tmp/cmdline-tools ~/Android/Sdk/cmdline-tools/latest
```

Vérifier :

```bash
~/Android/Sdk/cmdline-tools/latest/bin/sdkmanager --version
```

### 2.3 Forcer IPv4 pendant les téléchargements

Si un téléchargement reste bloqué, lancer les commandes avec :

```bash
export JAVA_TOOL_OPTIONS="-Djava.net.preferIPv4Stack=true"
```

### 2.4 Installer les composants du SDK

```bash
export ANDROID_HOME="$HOME/Android/Sdk"
export ANDROID_SDK_ROOT="$HOME/Android/Sdk"
export PATH="$ANDROID_HOME/cmdline-tools/latest/bin:$ANDROID_HOME/platform-tools:$PATH"

# Accepter toutes les licences
yes | sdkmanager --licenses

# Installer ce qui est nécessaire au projet
sdkmanager --install "platform-tools" "platforms;android-36" "build-tools;36.0.0"
```

À la fin, on doit avoir :

```bash
ls ~/Android/Sdk
# build-tools  cmdline-tools  licenses  platforms  platform-tools

ls ~/Android/Sdk/platforms
# android-36

ls ~/Android/Sdk/build-tools
# 35.0.0  36.0.0
```

> `35.0.0` peut être ajouté automatiquement par Gradle. C'est normal.

### 2.5 Rendre les variables permanentes (optionnel mais conseillé)

Ajouter à `~/.bashrc` (ou `~/.zshrc`) :

```bash
export ANDROID_HOME="$HOME/Android/Sdk"
export ANDROID_SDK_ROOT="$HOME/Android/Sdk"
export PATH="$ANDROID_HOME/cmdline-tools/latest/bin:$ANDROID_HOME/platform-tools:$PATH"
export JAVA_HOME=/usr/lib/jvm/java-21-openjdk
```

Puis recharger :

```bash
source ~/.bashrc
```

---

## 3. Installer Java 21

```bash
sudo pacman -S jdk21-openjdk
```

Vérifier :

```bash
/usr/lib/jvm/java-21-openjdk/bin/java -version
```

> Le projet compile avec **JDK 21**. Utiliser la variable `JAVA_HOME` au moment
> du build (voir section 6).

---

## 4. Configurer Android Studio (IPv4 + rendu logiciel)

Le SDK Manager graphique et l'interface d'Android Studio peuvent se bloquer sur
Arch Linux / Wayland. On force IPv4 et le rendu logiciel.

Créer le fichier de configuration (adapter `2026.2.2` à votre version) :

```bash
mkdir -p ~/.config/Google/AndroidStudio2026.2.2

cat > ~/.config/Google/AndroidStudio2026.2.2/studio64.vmoptions <<'EOF'
-Djava.net.preferIPv4Stack=true
-Dskiko.renderApi=SOFTWARE
EOF
```

Pour trouver le bon nom de dossier :

```bash
ls ~/.config/Google/
```

Explications :

| Option | Rôle |
|---|---|
| `-Djava.net.preferIPv4Stack=true` | Évite les blocages réseau IPv6 (SDK Manager, Gradle) |
| `-Dskiko.renderApi=SOFTWARE` | Évite l'écran noir / les artefacts sous Wayland |

---

## 5. Générer et configurer le dossier Android

### 5.1 Installer les dépendances web

```bash
cd ~/Documents/Mobile/CineTracks/app
npm install
```

### 5.2 Ajouter la plateforme Android (une seule fois)

```bash
npx cap add android
```

> Si le dossier `app/android` existe déjà, **ne pas** relancer cette commande.

### 5.3 Indiquer le chemin du SDK à Gradle

Obligatoire, sinon Gradle ne trouve pas le SDK :

```bash
cd ~/Documents/Mobile/CineTracks/app
echo "sdk.dir=$HOME/Android/Sdk" > android/local.properties
```

Vérifier :

```bash
cat android/local.properties
# sdk.dir=/home/harena/Android/Sdk
```

> Le chemin doit être **absolu**. `~` ne fonctionne pas dans ce fichier.

### 5.4 Vérifier la version de Gradle

Le projet utilise Gradle **8.14.3** (via le wrapper, rien à installer) :

```bash
grep distributionUrl android/gradle/wrapper/gradle-wrapper.properties
```

---

## 6. Compiler l'APK debug

```bash
cd ~/Documents/Mobile/CineTracks/app
npm run build
npx cap sync android

cd ~/Documents/Mobile/CineTracks/app/android
JAVA_HOME=/usr/lib/jvm/java-21-openjdk ./gradlew assembleDebug
```

L'APK est produit ici :

```text
~/Documents/Mobile/CineTracks/app/android/app/build/outputs/apk/debug/app-debug.apk
```

---

## 7. Ouvrir le projet dans Android Studio (optionnel)

```bash
cd ~/Documents/Mobile/CineTracks/app
npx cap open android
```

Puis :

1. Attendre la fin de la synchronisation Gradle.
2. **Build > Build Bundle(s) / APK(s) > Build APK(s)**.

> La ligne de commande de la section 6 est plus fiable et plus rapide.

---

## 8. Vérifications utiles

```bash
# SDK bien détecté
cat ~/Documents/Mobile/CineTracks/app/android/local.properties

# Java utilisé
/usr/lib/jvm/java-21-openjdk/bin/java -version

# Version de Gradle
grep distributionUrl ~/Documents/Mobile/CineTracks/app/android/gradle/wrapper/gradle-wrapper.properties

# APK présent
ls -lh ~/Documents/Mobile/CineTracks/app/android/app/build/outputs/apk/debug/app-debug.apk
```

---

## 9. Problèmes fréquents

| Symptôme | Cause | Solution |
|---|---|---|
| `SDK location not found` | `local.properties` absent/faux | Refaire la section 5.3 |
| SDK Manager bloqué / téléchargement figé | IPv6 | `export JAVA_TOOL_OPTIONS="-Djava.net.preferIPv4Stack=true"` + vmoptions |
| Android Studio écran noir sous Wayland | Rendu GPU | `-Dskiko.renderApi=SOFTWARE` dans `studio64.vmoptions` |
| `Unsupported class file major version` | Mauvais JDK | Utiliser `JAVA_HOME=/usr/lib/jvm/java-21-openjdk` |
| Gradle télécharge sans fin | Réseau / IPv6 | Forcer IPv4 (section 2.3) |
| `npx cap add android` échoue | Dossier déjà présent | Ne pas le relancer, utiliser `npx cap sync android` |

---

## 10. Résumé ultra-court

```bash
# 1) SDK déjà installé dans ~/Android/Sdk
# 2) Config Studio
mkdir -p ~/.config/Google/AndroidStudio2026.2.2
cat > ~/.config/Google/AndroidStudio2026.2.2/studio64.vmoptions <<'EOF'
-Djava.net.preferIPv4Stack=true
-Dskiko.renderApi=SOFTWARE
EOF

# 3) Build
cd ~/Documents/Mobile/CineTracks/app
echo "sdk.dir=$HOME/Android/Sdk" > android/local.properties
npm run build
npx cap sync android
cd android
JAVA_HOME=/usr/lib/jvm/java-21-openjdk ./gradlew assembleDebug
```
