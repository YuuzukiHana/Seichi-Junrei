import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'io.github.seichijunrei.app',
  appName: '圣地巡礼',
  webDir: 'dist-android',
  loggingBehavior: 'none',
  server: {
    androidScheme: 'https',
    cleartext: false,
  },
  android: {
    appendUserAgent: 'Seichi-Junrei/1.0 (https://github.com/YuuzukiHana/Seichi-Junrei)',
    allowMixedContent: false,
    backgroundColor: '#0e1624',
    captureInput: true,
    webContentsDebuggingEnabled: false,
  },
  plugins: {
    StatusBar: {
      overlaysWebView: false,
      style: 'DARK',
      backgroundColor: '#1b2b48',
    },
  },
};

export default config;
