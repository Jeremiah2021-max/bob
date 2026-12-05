import { CapacitorConfig } from '@capacitor/cli';

// Set VITE_API_URL to your production backend URL when building for release.
// For local dev testing on a physical device, use your machine's LAN IP
// e.g. http://192.168.x.x:3000
const serverUrl = process.env.CAPACITOR_SERVER_URL;

const config: CapacitorConfig = {
  appId: 'com.company.bob',
  appName: 'Bob',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
    // When CAPACITOR_SERVER_URL is set, the app loads from that URL live (dev only).
    // For production APK/AAB leave this unset so the app loads the bundled dist/.
    ...(serverUrl ? { url: serverUrl, cleartext: true } : {}),
  },
};

export default config;
