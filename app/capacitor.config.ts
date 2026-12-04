import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'mg.itu.cinetracks',
  appName: 'CineTracks',
  webDir: 'dist',
  server: {
    androidScheme: 'http',
  },
  plugins: {
    FirebaseAuthentication: {
      skipNativeAuth: false,
      providers: ['google.com'],
    },
  },
};

export default config;
