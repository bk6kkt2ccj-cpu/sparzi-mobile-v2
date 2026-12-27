import { Component, type ErrorInfo, type ReactNode } from 'react';
import { StatusBar } from 'expo-status-bar';
import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { BottomTabBar, DemoNoticeBar, TopBar } from './src/components/AppChrome.tsx';
import { radii, spacing } from './src/design/tokens.ts';
import { CirclesScreen } from './src/screens/CirclesScreen.tsx';
import { CreatePostScreen } from './src/screens/CreatePostScreen.tsx';
import { HomeFeedScreen } from './src/screens/HomeFeedScreen.tsx';
import { LoginScreen } from './src/screens/LoginScreen.tsx';
import { MessagesScreen } from './src/screens/MessagesScreen.tsx';
import { MySpaceScreen } from './src/screens/MySpaceScreen.tsx';
import { NotificationsScreen } from './src/screens/NotificationsScreen.tsx';
import { PeopleScreen } from './src/screens/PeopleScreen.tsx';
import { RegistrationScreen } from './src/screens/RegistrationScreen.tsx';
import { SettingsPrivacyScreen } from './src/screens/SettingsPrivacyScreen.tsx';
import { UserProfileScreen } from './src/screens/UserProfileScreen.tsx';
import { WatchScreen } from './src/screens/WatchScreen.tsx';
import { WelcomeScreen } from './src/screens/WelcomeScreen.tsx';
import { SparziStoreProvider, useSparziStore } from './src/state/SparziStore.tsx';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class SparziErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error?.message || 'Unexpected display error.' };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Error is displayed directly to the user in the fallback UI below.
  }

  render() {
    if (this.state.hasError) {
      return (
        <View style={styles.errorScreen}>
          <Text style={styles.errorTitle}>sparzi.</Text>
          <Text style={styles.errorHeading}>Something interrupted the view</Text>
          <Text style={styles.errorBody}>{this.state.message}</Text>
          <Pressable
            onPress={() => {
              this.setState({ hasError: false, message: '' });
              if (typeof globalThis !== 'undefined' && 'location' in globalThis) {
                globalThis.location?.reload?.();
              }
            }}
            style={styles.retryBtn}
          >
            <Text style={styles.retryText}>Reload Sparzi</Text>
          </Pressable>
        </View>
      );
    }
    return this.props.children;
  }
}

function SparziShell() {
  const { state, palette, goBackFromOverlay, navigate, showToast } = useSparziStore();
  const screen = state.activeScreen;
  const isAuth = screen === 'welcome' || screen === 'registration' || screen === 'login';
  const inActiveChat = !isAuth && screen === 'messages' && Boolean(state.selectedConversationId);

  const renderScreen = () => {
    switch (screen) {
      case 'welcome':
        return <WelcomeScreen />;
      case 'registration':
        return <RegistrationScreen />;
      case 'login':
        return <LoginScreen />;
      case 'home':
        return <HomeFeedScreen />;
      case 'watch':
        return <WatchScreen />;
      case 'create':
        return <CreatePostScreen />;
      case 'circles':
        return <CirclesScreen />;
      case 'my_space':
        return <MySpaceScreen />;
      case 'messages':
        return <MessagesScreen />;
      case 'notifications':
        return <NotificationsScreen />;
      case 'settings':
        return <SettingsPrivacyScreen />;
      case 'people':
        return <PeopleScreen />;
      case 'user_profile':
        return <UserProfileScreen />;
    }
  };

  const overlayTitle =
    screen === 'messages'
      ? 'Messages'
      : screen === 'notifications'
        ? 'Notifications'
        : screen === 'settings'
          ? 'Settings & Privacy'
          : screen === 'people'
            ? 'Find Friends'
            : screen === 'user_profile'
              ? 'Profile'
              : undefined;

  const handleBack =
    screen === 'settings'
      ? () => navigate('my_space')
      : screen === 'user_profile'
        ? () => navigate('people')
        : screen === 'messages' || screen === 'notifications' || screen === 'people'
          ? goBackFromOverlay
          : undefined;

  return (
    <SafeAreaView
      style={[styles.safe, { backgroundColor: isAuth ? palette.voidBg : palette.baseBg }]}
      edges={isAuth ? [] : ['top', 'left', 'right']}
    >
      <StatusBar style="light" />
      <KeyboardAvoidingView
        style={styles.keyboardWrap}
        behavior={Platform.OS === 'ios' ? 'padding' : Platform.OS === 'android' ? 'height' : undefined}
      >
        {!isAuth && (
          <>
            <TopBar title={overlayTitle} onBack={handleBack} />
            {!inActiveChat && <DemoNoticeBar />}
          </>
        )}

        <View style={styles.content}>{renderScreen()}</View>

        {state.toastText && (
          <Pressable
            onPress={() => showToast('')}
            accessibilityRole="alert"
            accessibilityLabel={state.toastText}
            style={[
              styles.toast,
              {
                backgroundColor: 'rgba(6, 40, 24, 0.96)',
                borderColor: palette.emeraldBright,
              },
            ]}
          >
            <Text style={[styles.toastText, { color: palette.textPrimary }]}>{state.toastText}</Text>
          </Pressable>
        )}

        {!isAuth && !inActiveChat && <BottomTabBar />}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <SparziErrorBoundary>
      <SafeAreaProvider>
        <SparziStoreProvider>
          <SparziShell />
        </SparziStoreProvider>
      </SafeAreaProvider>
    </SparziErrorBoundary>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    width: '100%',
    height: '100%',
    overflow: 'hidden',
  },
  keyboardWrap: {
    flex: 1,
    width: '100%',
    minHeight: 0,
    overflow: 'hidden',
  },
  content: {
    flex: 1,
    width: '100%',
    minHeight: 0,
    overflow: 'hidden',
  },
  toast: {
    alignSelf: 'center',
    maxWidth: 420,
    marginHorizontal: spacing.lg,
    marginBottom: spacing.sm,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.sm + 1,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  toastText: {
    fontSize: 12.5,
    fontWeight: '700',
    textAlign: 'center',
  },
  errorScreen: {
    flex: 1,
    backgroundColor: '#080D18',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 12,
  },
  errorTitle: {
    color: '#FFFFFF',
    fontSize: 38,
    fontWeight: '900',
    fontStyle: 'italic',
  },
  errorHeading: {
    color: '#3EE659',
    fontSize: 18,
    fontWeight: '800',
    textAlign: 'center',
  },
  errorBody: {
    color: '#D4E0F5',
    fontSize: 14,
    textAlign: 'center',
    maxWidth: 320,
  },
  retryBtn: {
    marginTop: 8,
    minHeight: 48,
    paddingHorizontal: 28,
    borderRadius: 999,
    backgroundColor: '#16A338',
    borderWidth: 1.5,
    borderColor: '#3EE659',
    alignItems: 'center',
    justifyContent: 'center',
  },
  retryText: {
    color: '#031509',
    fontSize: 15,
    fontWeight: '800',
  },
});
