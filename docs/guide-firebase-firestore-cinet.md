# Guide Firebase + Firestore pour CineT

Projet : Vue + Vite + Capacitor. Firebase project : `cinetracks-c07d6`.

## 1. Créer le projet Firebase

1. Ouvrir https://console.firebase.google.com puis **Add project**.
2. Project settings (engrenage) > **Your apps** > icône Web `</>` > nommer l'app (ex. CineT).
3. Copier l'objet `firebaseConfig`.

## 2. Installer le SDK

```bash
cd app
npm install firebase
```

npm récent : les scripts `postinstall` de `@firebase/util` et `protobufjs` peuvent être bloqués. Ce n'est qu'un avertissement. Pour choisir : `npm install-scripts deny <pkg>` ou `approve <pkg>`.

## 3. Variables d'environnement (`app/.env`)

```
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
```

- Pas de guillemets ni d'espaces autour du `=`.
- Seules les variables préfixées `VITE_` sont visibles dans le code.
- Redémarrer `npm run dev` après modification.
- Ajouter `.env` au `.gitignore`.

## 4. Initialisation (`src/services/firebase.ts`)

```ts
import { initializeApp } from 'firebase/app';
import { getAuth, initializeAuth, indexedDBLocalPersistence } from 'firebase/auth';
import { initializeFirestore, persistentLocalCache } from 'firebase/firestore';
import { Capacitor } from '@capacitor/core';

const app = initializeApp({
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
});

export const auth = Capacitor.isNativePlatform()
  ? initializeAuth(app, { persistence: indexedDBLocalPersistence })
  : getAuth(app);

export const db = initializeFirestore(app, {
  localCache: persistentLocalCache({}),
});
```

## 5. Authentication

Console : Authentication > Sign-in method > activer **Email/Password** et **Google**.

`src/composables/useAuth.ts` :

```ts
import { ref } from 'vue';
import { onAuthStateChanged, signInWithEmailAndPassword,
         createUserWithEmailAndPassword, signOut, User } from 'firebase/auth';
import { auth } from '@/services/firebase';

const user = ref<User | null>(null);
const ready = ref(false);
onAuthStateChanged(auth, (u) => { user.value = u; ready.value = true; });

export function useAuth() {
  return {
    user, ready,
    login: (e: string, p: string) => signInWithEmailAndPassword(auth, e, p),
    register: (e: string, p: string) => createUserWithEmailAndPassword(auth, e, p),
    logout: () => signOut(auth),
  };
}
```

### Page protégée (Vue Router)

```ts
router.beforeEach(async (to) => {
  const { user, ready } = useAuth();
  if (!ready.value) await new Promise(r => { const s = watch(ready, v => { if (v) { s(); r(null); } }); });
  if (to.meta.requiresAuth && !user.value) return '/login';
});
```

Ajouter `meta: { requiresAuth: true }` sur la route « Ma liste ».

## 6. Connexion Google

Web :

```ts
import { GoogleAuthProvider, signInWithPopup } from 'firebase/auth';
signInWithPopup(auth, new GoogleAuthProvider());
```

Android (Capacitor) :

```bash
npm install @capacitor-firebase/authentication
```

`capacitor.config.ts` :

```ts
plugins: {
  FirebaseAuthentication: { skipNativeAuth: false, providers: ['google.com'] },
},
```

Puis :

1. Ajouter une app Android dans Firebase (même package que `appId` Capacitor).
2. Placer `google-services.json` dans `android/app/`.
3. Ajouter le SHA-1 (`cd android && ./gradlew signingReport`) dans Project settings.
4. Suivre la doc du plugin pour `variables.gradle`.
5. `npx cap sync android`.

```ts
import { FirebaseAuthentication } from '@capacitor-firebase/authentication';
export async function loginWithGoogle() {
  if (Capacitor.isNativePlatform()) await FirebaseAuthentication.signInWithGoogle();
  else await signInWithPopup(auth, new GoogleAuthProvider());
}
```

Après publication Play Store : ajouter aussi le SHA-1 de **App signing** (Play Console).

## 7. Firestore

### Création

Console > Firestore Database > **Create database** > choisir l'emplacement > mode **Production** (recommandé).

### Structure conseillée

```
users/{uid}/items/{itemId}
```

### Règles de sécurité

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId}/{document=**} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
  }
}
```

### Lecture / écriture

```ts
import { collection, doc, getDocs, setDoc, deleteDoc } from 'firebase/firestore';
import { db } from '@/services/firebase';

const col = (uid: string) => collection(db, 'users', uid, 'items');

export const loadItems = async (uid: string) =>
  (await getDocs(col(uid))).docs.map(d => ({ id: d.id, ...d.data() }));

export const saveItem = (uid: string, item: { id: string }) =>
  setDoc(doc(db, 'users', uid, 'items', item.id), item);

export const removeItem = (uid: string, id: string) =>
  deleteDoc(doc(db, 'users', uid, 'items', id));
```

## 8. Synchronisation avec Preferences (cache hors ligne)

- **Lecture** : afficher d'abord `Preferences`, puis charger Firestore et mettre à jour le cache.
- **Écriture** : écrire dans `Preferences`, puis dans Firestore (mise en attente hors ligne grâce à `persistentLocalCache`).
- **Première connexion** : si Firestore est vide et `Preferences` non vide, envoyer les données locales une fois.
- **Changement de compte** : clé par utilisateur (`items_${uid}`) ou vider le cache.

## 9. Compiler après modification

```bash
npm run build
npx cap sync android
```

## 10. Dépannage

| Problème | Cause probable |
|---|---|
| `permission-denied` | Règles Firestore ou utilisateur non connecté |
| `DEVELOPER_ERROR` (Google) | SHA-1 manquant ou Google non activé |
| Variables `undefined` | Nom sans `VITE_` ou serveur non redémarré |
| Connexion perdue au redémarrage mobile | `indexedDBLocalPersistence` manquant |
| `4 high severity vulnerabilities` | `npm audit` ; éviter `audit fix --force` |

## 11. Sécurité

- La config Firebase client n'est pas un secret : ce sont les **règles** qui protègent les données.
- Ne jamais laisser Firestore en mode test.
- Garder le keystore Android et ses mots de passe en lieu sûr.
