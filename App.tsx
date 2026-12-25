import { StatusBar } from 'expo-status-bar';
import { Pressable, StyleSheet, Text, View } from 'react-native';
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
import { RegistrationScreen } from './src/screens/RegistrationScreen.tsx';
import { SettingsPrivacyScreen } from './src/screens/SettingsPrivacyScreen.tsx';
import { WatchScreen } from './src/screens/WatchScreen.tsx';
import { WelcomeScreen } from './src/screens/WelcomeScreen.tsx';
import { SparziStoreProvider, useSparziStore } from './src/state/SparziStore.tsx';

function SparziShell() {
  const { state, palette, goBackFromOverlay, navigate, showToast } = useSparziStore();
  const screen = state.activeScreen;
  const isAuth = screen === 'welcome' || screen === 'registration' || screen === 'login';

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
    }
  };

  const overlayTitle =
    screen === 'messages'
      ? 'Messages'
      : screen === 'notifications'
        ? 'Notifications'
        : screen === 'settings'
          ? 'Settings & Privacy'
          : undefined;

  const handleBack =
    screen === 'settings'
      ? () => navigate('my_space')
      : screen === 'messages' || screen === 'notifications'
        ? goBackFromOverlay
        : undefined;

  return (
    <SafeAreaView
      style={[styles.safe, { backgroundColor: palette.baseBg }]}
      edges={['top', 'bottom']}
    >
      <StatusBar style="light" />
      {!isAuth && (
        <>
          <TopBar title={overlayTitle} onBack={handleBack} />
          <DemoNoticeBar />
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
              backgroundColor: palette.emeraldDark,
              borderColor: palette.emeraldBright,
            },
          ]}
        >
          <Text style={[styles.toastText, { color: palette.textPrimary }]}>{state.toastText}</Text>
        </Pressable>
      )}

      {!isAuth && <BottomTabBar />}
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <SparziStoreProvider>
        <SparziShell />
      </SparziStoreProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  content: {
    flex: 1,
  },
  toast: {
    marginHorizontal: spacing.lg,
    marginBottom: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.md,
    borderWidth: 1,
  },
  toastText: {
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
  },
});
