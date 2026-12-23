import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'za.co.pilotfile.app',
  appName: 'Pilot File',
  webDir: 'dist-app',
  backgroundColor: '#08122a',
  server: { androidScheme: 'https' },
  plugins: {
    // White status bar icons on the navy header. src/lib/native.ts hides the splash once the app has drawn.
    SystemBars: { style: 'DARK', insetsHandling: 'css', initialViewportFitValueHint: 'cover' },
    SplashScreen: { launchAutoHide: false, launchFadeOutDuration: 200, backgroundColor: '#08122a' },
  },
}

export default config
