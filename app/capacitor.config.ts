import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'mg.nut.cinetracks',
  appName: 'CineTracks',
  webDir: 'dist',
  server: {
    androidScheme: 'http',
  },
  plugins: {
    FirebaseAuthentication: {
      // On utilise le SDK Firebase JS comme source de vérité.
      skipNativeAuth: true,
      providers: ['google.com'],
    },
  },
};

export default config;
