import { useRef } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, type Href } from 'expo-router';
import { formatDuration } from '@/lib/format';
import { useStore } from '@/store/useStore';
import { Button, Card, Chip, Dim, H2, NumberField, Screen } from '@/ui/components';
import { useConfirm } from '@/ui/confirm';
import { BackupCard } from '@/ui/BackupCard';
import { FeedbackCard } from '@/ui/FeedbackCard';
import { ShareCard } from '@/ui/ShareCard';
import { ThemeCard } from '@/ui/ThemeCard';
import { theme } from '@/ui/theme';
import { useKeepScrollAcrossThemeChange } from '@/ui/themeReload';

/**
 * The three rest lengths worth a dedicated button. Anything else is a job for the stepper
 * beside them - a row of five presets was a menu to read rather than a shortcut to tap, and
 * the two long ones were rarely the answer.
 */
const REST_PRESETS = [45, 60, 90] as const;

export default function SettingsScreen() {
  const profile = useStore((s) => s.profile);
  const settings = useStore((s) => s.settings);
  const updateSettings = useStore((s) => s.updateSettings);
  const setDefaultRest = useStore((s) => s.setDefaultRest);
  const resetAll = useStore((s) => s.resetAll);
  const confirm = useConfirm();
  const scroller = useRef<ScrollView>(null);
  const onScroll = useKeepScrollAcrossThemeChange(scroller);

  /*
   * The only irreversible thing in the app, and the only one that asks you to type.
   *
   * Two buttons stop a mistap. They do not stop a decision made in three seconds, and there is
   * no undo, no server copy and no bin to fish it back out of - only whatever backup you
   * happened to export. So the second step is your own name, which is the one word that cannot
   * be produced by muscle memory and that nobody but you can be expected to know.
   *
   * The name is optional in the profile, so when it is blank the word is ERASE. A gate
   * that disappears when a field is empty is not a gate.
   */
  const eraseWord = profile.displayName.trim();
  async function handleReset() {
    const ok = await confirm({
      title: 'Erase everything?',
      message:
        'Your profile, plans and every logged workout will be deleted from this device. This cannot be undone.',
      confirmLabel: 'Erase',
      destructive: true,
      requireText: {
        value: eraseWord === '' ? 'ERASE' : eraseWord,
        prompt:
          eraseWord === ''
            ? 'Type ERASE to confirm'
            : `Type your name, ${eraseWord}, to confirm`,
        placeholder: eraseWord === '' ? 'ERASE' : eraseWord,
      },
    });
    if (ok) resetAll();
  }
  return (
    <Screen>
      {/*
        * Changing the theme restarts the app, and the picker is most of a page down from here.
        * This is what brings you back to it rather than to the top - see ui/themeReload.ts.
        */}
      <ScrollView
        ref={scroller}
        onScroll={onScroll}
        scrollEventThrottle={100}
        contentContainerStyle={s.content}
        keyboardShouldPersistTaps="handled"
      >
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/profile' as Href)}
          testID="open-profile"
          style={({ pressed }) => pressed && { opacity: 0.7 }}
        >
          <Card style={s.link}>
            <Ionicons name="person-circle-outline" size={28} color={theme.color.accent} />
            <View style={{ flex: 1 }}>
              <H2>Profile</H2>
              <Dim numberOfLines={1}>{profile.displayName.trim() || 'Your name and body measurements'}</Dim>
            </View>
            <Ionicons name="chevron-forward" size={20} color={theme.color.textFaint} />
          </Card>
        </Pressable>
        {/*
          * The settings run cheapest-to-decide first: units is one tap you make once, rest is a
          * number, the look is eight things to compare. Backup and About sit at the bottom
          * because neither is a setting - one is a chore and the other is a reference.
          */}
        <Card>
          <H2>Units</H2>
          <View style={[s.row, s.spaced]}>
            {(['kg', 'lb'] as const).map((u) => (
              <Chip
                key={u}
                label={u}
                testID={`unit-${u}`}
                active={settings.unit === u}
                onPress={() => updateSettings({ unit: u })}
              />
            ))}
          </View>
          {/*
            * No note here. It used to explain that weights are stored in kilograms underneath
            * and that switching never rewrites your history - true, and reassuring exactly once,
            * after which it was a paragraph sitting under two buttons forever. The behaviour it
            * described is pinned by a test instead; see settings.screen.test.tsx.
            */}
          <Text style={[s.label, s.spaced]}>EXERCISE PHOTOS</Text>
          <View style={s.row}>
            <Chip
              label="Show photos"
              active={settings.showExercisePhotos}
              onPress={() => updateSettings({ showExercisePhotos: true })}
            />
            <Chip
              label="Drawings only"
              active={!settings.showExercisePhotos}
              onPress={() => updateSettings({ showExercisePhotos: false })}
            />
          </View>
          <Dim style={s.hint}>
            Photos come from a public exercise dataset whose image licence was never confirmed by
            its maintainer. Turning them off uses the drawn muscle figures instead, which need no
            network and carry no third-party rights. See THIRD-PARTY-NOTICES.md.
          </Dim>
        </Card>
        {/*
          * Rest applies to every exercise, so it belongs here rather than in each plan. The
          * store retimes existing plans to match - see setDefaultRest.
          *
          * One row: the three presets and the stepper sit together, because they are one
          * choice made two ways. Stacked, with a paragraph above them, this was the tallest
          * card on the page for a setting most people touch once.
          */}
        <Card>
          <H2>Rest timer</H2>
          <View style={[s.row, s.wrap, s.restRow]}>
            {REST_PRESETS.map((sec) => (
              <Chip
                key={sec}
                label={formatDuration(sec)}
                active={settings.defaultRestSec === sec}
                onPress={() => setDefaultRest(sec)}
                testID={`rest-${sec}`}
              />
            ))}
            <NumberField
              testID="rest-seconds"
              value={settings.defaultRestSec}
              suffix="sec"
              width={116}
              step={15}
              onChange={(n) => setDefaultRest(n ?? 0)}
            />
          </View>
          <Dim style={s.hint}>Starts when you record a set. Zero turns it off.</Dim>
        </Card>
        <ThemeCard />
        <BackupCard />
        {/*
          * Below the settings and above About: it is not a setting, and the version number
          * someone is about to quote in a bug report is right underneath it.
          */}
        <FeedbackCard />
        {/* About: the version and the QR code, last because neither is a setting. */}
        <ShareCard />

        <Button label="Erase all data" variant="danger" testID="erase" onPress={() => void handleReset()} />
      </ScrollView>
    </Screen>
  );
}

const s = StyleSheet.create({
  content: { padding: theme.space(4), gap: theme.space(3), paddingBottom: theme.space(12) },
  label: {
    color: theme.color.textFaint,
    fontSize: theme.font.tiny,
    fontWeight: '800',
    letterSpacing: 1,
    marginBottom: theme.space(1.5),
  },
  spaced: { marginTop: theme.space(3) },
  hint: { marginTop: theme.space(1), lineHeight: 19 },
  link: { flexDirection: 'row', alignItems: 'center', gap: theme.space(3) },
  row: { flexDirection: 'row', gap: theme.space(1.5), alignItems: 'center' },
  // Presets and stepper share a line; a little more gap so the field is not crowded by chips.
  restRow: { gap: theme.space(2) },
  wrap: { flexWrap: 'wrap', marginTop: theme.space(2) },
});
