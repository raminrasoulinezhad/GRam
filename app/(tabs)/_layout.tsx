import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs, router, type Href } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { theme } from '@/ui/theme';

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: theme.color.bg },
        headerTintColor: theme.color.text,
        headerTitleStyle: { fontWeight: '800', fontSize: 20 },
        headerShadowVisible: false,
        headerRight: () => <HeaderButtons />,
        tabBarStyle: {
          backgroundColor: theme.color.surface,
          borderTopColor: theme.color.border,
        },
        tabBarActiveTintColor: theme.color.accent,
        tabBarInactiveTintColor: theme.color.textFaint,
        sceneStyle: { backgroundColor: theme.color.bg },
      }}
    >
      {/*
        * "My week", not "Plans". The plans on this tab are not a library to pick from - they
        * are the days of one training week, read together and checked for balance at the
        * bottom of the screen. Naming it after the week is what makes that make sense.
        */}
      <Tabs.Screen
        name="index"
        options={{
          title: 'My week',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="calendar" color={color} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="exercises"
        options={{
          title: 'Exercises',
          tabBarIcon: ({ color, size }) => <Ionicons name="barbell" color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="body"
        options={{
          title: 'Body',
          tabBarIcon: ({ color, size }) => <Ionicons name="body" color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="history"
        options={{
          title: 'History',
          tabBarIcon: ({ color, size }) => <Ionicons name="time" color={color} size={size} />,
        }}
      />
    </Tabs>
  );
}

/** The top right of every tab. */
function HeaderButtons() {
  return (
    <View style={s.buttons}>
      <HeaderButton icon="notifications-outline" label="Notifications" href="/notifications" />
      <HeaderButton icon="settings-outline" label="Settings" href="/settings" />
    </View>
  );
}

function HeaderButton({
  icon,
  label,
  href,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  href: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={() => router.push(href as Href)}
      testID={`open${href.replace('/', '-')}`}
      style={({ pressed }) => [s.button, pressed && { opacity: 0.6 }]}
    >
      <Ionicons name={icon} size={24} color={theme.color.text} />
    </Pressable>
  );
}

const s = StyleSheet.create({
  buttons: { flexDirection: 'row', paddingRight: theme.space(2) },
  // 44px square: the smallest target a thumb hits reliably.
  button: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});
