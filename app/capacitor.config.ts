import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'mg.itu.cinetracks',
  appName: 'CineTracks',
  webDir: 'dist',
  server: {
    androidScheme: 'http',
  },
};

export default config;
