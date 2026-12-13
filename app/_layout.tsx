import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { BackupReminder } from '@/ui/BackupReminder';
import { BirthdayGreeting } from '@/ui/BirthdayGreeting';
import { ConfirmProvider } from '@/ui/confirm';
import { ExerciseSheetProvider } from '@/ui/ExerciseSheet';
import { MilestoneCelebration } from '@/ui/Milestones';
import { OpenInBrowser } from '@/ui/OpenInBrowser';
import { Splash } from '@/ui/Splash';
import { useAutoBackup } from '@/ui/useAutoBackup';
import { useDropboxBackup } from '@/ui/useDropboxBackup';
import { useSessionRecovery } from '@/ui/useSessionRecovery';
import { useVersionLog } from '@/ui/useVersionLog';
import { WhatsNew } from '@/ui/WhatsNew';
import { useWalkRun } from '@/ui/useWalkRun';
import { useViewportHeight } from '@/ui/useViewportHeight';
import { useThemeSync } from '@/ui/useThemeSync';
import { theme } from '@/ui/theme';

/*
 * Keeps the tabs underneath any page the app is reloaded on. Changing the theme reloads Settings,
 * and an installed app has no browser back button, so without this there would be no way out.
 */
export const unstable_settings = { anchor: '(tabs)' };

export default function RootLayout() {
  // At the root so the backup file tracks the data, not whichever screen happens to be open.
  useAutoBackup();
  useDropboxBackup();
  // Keeps the layout inside the space the on-screen keyboard leaves.
  useViewportHeight();
  // Records which builds this device has run, for Settings > About.
  useVersionLog();
  // Closes workouts left open on an earlier day, so none is stranded as "in progress".
  useSessionRecovery();
  // The walk's clock and its notifications, for as long as a walk is running.
  useWalkRun();
  // Catches the painted palette up with the stored one - see the hook for when they diverge.
  useThemeSync();

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: theme.color.bg }}>
      <SafeAreaProvider>
        {/* Dark glyphs on the light palettes; white ones would vanish into a white ground. */}
        <StatusBar style={theme.light ? 'dark' : 'light'} />
        <Splash>
          <ConfirmProvider>
            <ExerciseSheetProvider>
          {/* Above the navigator so they are visible on every screen, not just the tabs. */}
          {/*
            First of the three, and above the rest on purpose: it is the only one that says the
            app cannot be installed from here, which is worth knowing before anything else.
          */}
          <OpenInBrowser />
          <BirthdayGreeting />
          <BackupReminder />
          <Stack
            screenOptions={{
              headerStyle: { backgroundColor: theme.color.bg },
              headerTintColor: theme.color.text,
              headerTitleStyle: { fontWeight: '700' },
              headerShadowVisible: false,
              contentStyle: { backgroundColor: theme.color.bg },
            }}
          >
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen name="notifications" options={{ title: 'Notifications' }} />
            <Stack.Screen name="settings" options={{ title: 'Settings' }} />
            <Stack.Screen name="profile" options={{ title: 'Profile' }} />
            <Stack.Screen name="plan/[id]" options={{ title: 'Edit plan' }} />
            <Stack.Screen name="session/[id]" options={{ title: 'Workout' }} />
            <Stack.Screen name="exercise/[id]" options={{ title: 'Exercise' }} />
            {/* Title is set by the screen itself - it is the muscle's name. */}
            <Stack.Screen name="muscle/[muscle]" options={{ title: 'Muscle' }} />
            <Stack.Screen name="picker" options={{ presentation: 'modal', title: 'Add exercise' }} />
            <Stack.Screen name="history/[id]" options={{ title: 'Workout' }} />
            <Stack.Screen name="replan/[id]" options={{ title: 'Review plan' }} />
            <Stack.Screen name="walk" options={{ title: 'Weird walking' }} />
            <Stack.Screen name="walk-run" options={{ title: 'Weird walking' }} />
            </Stack>
              <MilestoneCelebration />
              <WhatsNew />
            </ExerciseSheetProvider>
          </ConfirmProvider>
        </Splash>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
