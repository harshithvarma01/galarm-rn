import React, { useState } from 'react';
import * as Notifications from 'expo-notifications';
import { View, Text, StyleSheet } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { AlarmProvider } from './src/context/AlarmContext';
import { HomeScreen } from './src/screens/HomeScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';

type Screen = 'home' | 'settings';

// ─── Global Error Boundary ────────────────────────────────────────────────────
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: any) {
    super(props);
    this.state = { hasError: false, error: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error?.message || String(error) };
  }

  componentDidCatch(error: Error, info: any) {
    console.log('[ErrorBoundary] Caught error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <View style={errStyles.container}>
          <Text style={errStyles.title}>⚠️ App Error</Text>
          <Text style={errStyles.msg}>{this.state.error}</Text>
          <Text style={errStyles.hint}>
            Restart the app to continue. Your alarm settings are saved.
          </Text>
        </View>
      );
    }
    return this.props.children;
  }
}

const errStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#06060e',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
  },
  title: {
    color: '#ff4040',
    fontSize: 22,
    fontWeight: '900',
    marginBottom: 16,
  },
  msg: {
    color: '#ff8080',
    fontSize: 13,
    textAlign: 'center',
    marginBottom: 16,
    fontFamily: 'monospace',
  },
  hint: {
    color: '#555',
    fontSize: 13,
    textAlign: 'center',
  },
});
// ─────────────────────────────────────────────────────────────────────────────

export default function App() {
  // Ensure notifications show while app is foregrounded
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
  const [screen, setScreen] = useState<Screen>('home');

  return (
    <ErrorBoundary>
      <AlarmProvider>
        <StatusBar style="light" backgroundColor="#06060e" translucent />
        {screen === 'home' && (
          <HomeScreen onNavigateSettings={() => setScreen('settings')} />
        )}
        {screen === 'settings' && (
          <SettingsScreen onBack={() => setScreen('home')} />
        )}
      </AlarmProvider>
    </ErrorBoundary>
  );
}
