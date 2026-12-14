# Changelog

All notable changes to GRam. Format follows [Keep a Changelog](https://keepachangelog.com);
versions follow [Semantic Versioning](https://semver.org).

Each entry notes its **storage schema version**. Upgrading between any two releases preserves
all plans and logged workouts — see [docs/RELEASING.md](docs/RELEASING.md).

## [1.10.55] - 2026-12-13

Storage schema **v8**, unchanged.

### Fixed

- **Erase all data no longer empties your Dropbox backup.** It used to upload the empty app over the saved file two seconds later. Erasing now disconnects Dropbox and leaves the file there.
- **Connecting Dropbox on a new, empty phone no longer overwrites the backup already there.** An app with no plans, workouts or walk is never uploaded.

## [1.10.54] - 2026-12-13

Storage schema **v8**, unchanged.

### Changed

- **Day cards on My week have no Start button.** Tap a day to open it, and start it from there.

## [1.10.53] - 2026-12-13

Storage schema **v8**, unchanged.

### Changed

- **"Erase all data" moved into Settings, Backup and transfer**, at the end of the section.

## [1.10.52] - 2026-12-13

Storage schema **v8**, unchanged.

### Changed

- **"Add to my week" asks only which day.** Weird walking has its own button, "Add a single workout", under the week box. It shows until the walk is added.

### Removed

- "Start an empty workout" on My week.

## [1.10.51] - 2026-12-13

Storage schema **v8**, unchanged.

### Added

- **Two themes between dark and bright.** Slate is a mid grey-blue that leans dark. Stone is a warm mid grey that leans light.

## [1.10.50] - 2026-12-13

Storage schema **v8**, unchanged.

### Changed

- **Backup and transfer has two parts, Dropbox and Local.** The counts of plans, workouts and sets, and the dates under them, are gone.

## [1.10.49] - 2026-12-13

Storage schema **v8**, unchanged.

### Changed

- **Settings is a list of sections that expand**: Profile, Units, Exercise photos, Rest timer, Theme, Backup and transfer, Tell me something, About. Opening one closes the other.
- Profile opens inside Settings instead of on its own page. "Look" is now called "Theme".
- The backup warning opens straight onto the backup section.

### Fixed

- After changing the theme, the theme picker no longer pops open on every later visit to Settings.

## [1.10.48] - 2026-12-13

Storage schema **v8**, unchanged.

### Changed

- **"Add to my week" sits inside the week box**, after the last day.

## [1.10.47] - 2026-12-13

Storage schema **v8**, unchanged.

### Added

- **Notifications**, behind the bell beside the gear: a list of text notes about your week, such as a muscle no day trains. Tap one to act on it, or close it to ignore it.

### Changed

- The "Your week" box and the "Unchanged for 9 weeks" line left My week. Both are notifications now.

## [1.10.46] - 2026-12-13

Storage schema **v8**, unchanged.

### Changed

- **Settings has its own button**, the gear at the top right of every tab. It holds units, exercise media, the rest timer, Look, backups, feedback, About and Erase.
- **Profile is a page inside Settings** and no longer a tab: your name, totals and body measurements.

## [1.10.45] - 2026-12-13

Storage schema **v8**, unchanged.

### Changed

- **Holiday colours last a week** instead of a day. Halloween and Christmas stay the week leading up to them.

### Added

- **A theme for each season.** Spring, Summer, Autumn and Winter each paint the first week of their season, starting on its first day. The existing holiday colours switch turns these off too.

## [1.10.44] - 2026-12-13

Storage schema **v8**, unchanged.

### Changed

- **My week has two groups.** Work days come first, in one frame, each showing only its name and its exercises. Single workouts (Weird walking) follow, showing only the name.
- **One button, "Add to my week",** asks whether you are adding a day plan or a single workout. It replaces the row of weekdays and the separate walk button.

## [1.10.38] - 2026-12-09

Storage schema **v8**, unchanged.

### Added

- **A Weird walking entry in History can be deleted**, from a bin button on its card, after the same "Delete?" question a workout asks.

## [1.10.37] - 2026-12-09

Storage schema **v8**, unchanged.

### Fixed

- **Deploys fail no more on Netlify's secret scan.** A walk-scheduler test held the QStash region address, which is also the value of the secret `QSTASH_URL` variable, so the scan refused to publish 1.10.36. The test uses a made-up address of the same shape.

## [1.10.36] - 2026-12-09

Storage schema **v8**, unchanged.

### Removed

- **The privacy note under "Tell me something"** ("Sends your message and the app version…"), as asked. What the form sends is unchanged: the message and the app version.

## [1.10.35] - 2026-12-09

Storage schema **v8**, unchanged.

### Security

- **The walk scheduler no longer repeats a setting's value in its reply.** 1.10.33 passed fetch's own error text through, and fetch puts the URL it was given in that text. A secret pasted into `QSTASH_URL` by mistake was therefore readable by anyone calling the public endpoint. The reply now says only that QStash could not be reached, and a `QSTASH_URL` that isn't an https address is refused by name, never by value.

## [1.10.34] - 2026-12-08

Storage schema **v8**, unchanged: finished walks were already kept in `walkLog`.

### Changed

- **Weird walking counts as a workout.** History lists finished walks among the workouts by date instead of below all of them, and they count toward "Last 7 days" and Profile's workout total. They add no sets.

## [1.10.33] - 2026-12-08

Storage schema **v8**, unchanged.

### Changed

- **"Background alerts are off" now shows the site's own reason**, for example `502: QStash answered 401: ...` or `503: Missing in Netlify: QSTASH_TOKEN`, so a setup problem can be read off the phone. The function log has it too. Only setting names are shown, never their values.

## [1.10.32] - 2026-12-08

Storage schema **v8**, unchanged.

### Fixed

- **The installed iPhone app fills the screen.** On some iOS versions a Home Screen app's full-height CSS stops short of the glass, leaving a band under the tab bar or above the header. An installed app now takes its height from the screen itself, which is right on every model.

## [1.10.31] - 2026-12-08

Storage schema **v8**, unchanged.

### Changed

- **Weird walking's background alerts are scheduled with Upstash QStash.** Before, a Netlify background function stayed awake for the whole walk, which cost about 10 credits an hour. Now QStash calls the new `walk-deliver` function at each row's second, so a walk costs a few seconds of function time. QStash sees only the walk id and row names; the encrypted rows stay on Netlify. This needs `QSTASH_TOKEN` (and `QSTASH_URL` for a US-region account) in Netlify's environment. `walk-schedule-background` and `deliverCues` are gone.

## [1.10.30] - 2026-12-08

Storage schema **v8**, unchanged. Settings gain `holidayThemes` (on), filled in by the defaults, so no migration step.

### Added

- **Holiday themes.** On Canadian holidays the app wears the day's colours, then goes back to your own look the next day: New Year (Dec 31–Jan 1), Valentine's Day, St. Patrick's Day, Easter (Good Friday to Easter Monday), Victoria Day, Canada Day, Labour Day, the National Day for Truth and Reconciliation, Thanksgiving, Halloween (Oct 25–31), Remembrance Day and Christmas (Dec 20 to Boxing Day). Your chosen theme is never changed. Turn it off in Profile → Look → Holiday themes. Every holiday palette passes the same contrast and body-map checks as the regular themes.
- **A "what's new" note** announces it once.

## [1.10.29] - 2026-12-08

Storage schema **v8**, unchanged.

### Changed

- **A walk no longer ticks.** Starting Weird walking used to loop a quiet clicking sound to keep the page awake, which iOS ignored anyway, and which could stop music you were playing. The site's alerts replace it.

### Removed

- **Leftover code.** Scheduling for a browser feature that never shipped, a second clock formatter, wheel and date helpers nothing called, and two packages (`expo-device`, `expo-localization`) nothing imported.

### Fixed

- **The roadmap no longer says nothing is ever transmitted.** Walk alerts pass through the site, encrypted.

## [1.10.28] - 2026-12-08

Storage schema **v8**, unchanged.

### Changed

- **Walk alerts are encrypted on the phone.** The site gets only each row's time, the phone's push address and ciphertext it has no key for. Before, it received the row text along with the phone's push keys.
- **The site forgets a walk once it ends.** A finished or cancelled walk's record is deleted instead of kept.
- **Walks from different people run side by side.** Each walk has its own random id. Starting one no longer cancels another person's, and nobody can guess an id to cancel or overwrite someone else's walk.
- **The site refuses rows more than six hours ahead,** so nothing can keep it awake, and billing, for longer than a walk.

### Removed

- **The once-a-minute backup sender.** It ran all month whether or not anyone walked. The background sender delivers every row on its own, and Netlify retries it if it fails.

## [1.10.27] - 2026-12-08

Storage schema **v8**, unchanged.

### Removed

- **The temporary Background alerts card is gone from Profile.** It confirmed that walk rows arrive in the background. If they can't, the walk's run screen still says so and why.

## [1.10.26] - 2026-12-08

Storage schema **v8**, unchanged.

### Fixed

- **Walk rows arrive while GRam is in the background.** The site was reading back its own just-written schedule through a cache that can lag a minute behind. It then skipped the row it had just claimed, and two minutes later gave up on it. It now reads its own writes.

### Added

- **The walk says when background alerts are off, and why.** Before, a refused push quietly fell back to banners the iPhone holds until GRam is opened again.
- **Profile → Background alerts (temporary).** Checks whether the site's push key is set and matches the app (yes or no only, never the key), and sends a test notification that arrives ten seconds later.

## [1.10.25] - 2026-12-08

Storage schema **v8**. Upgrading adds an empty walk; every plan and logged set is kept.

### Added

- **Weird walking is back, on its branch.** The treadmill walk from 1.10.9 to 1.10.20, rebuilt on top of the workout clock and the "what's new" popups.

## [1.10.24] - 2026-12-08

Storage schema **v7**, unchanged. Settings gain `seenNotice`, filled in by the existing defaults, so no migration step.

### Added

- **One-time "what's new" popups.** A release worth announcing can carry a short note. It pops up once after the update and goes away for good when you press **Got it**. A fresh install never sees notes about features it already had. The first note announces the workout clock.

## [1.10.23] - 2026-12-08

Storage schema **v7**, unchanged.

### Changed

- **The workout shows a running clock.** The top of a workout counts the time since it started as mm:ss, ticking every second, and goes to h:mm:ss past an hour. It replaces "Started 12m ago".

## [1.10.22] - 2026-12-07

Storage schema **v7**, unchanged.

### Added

- **Abs is a muscle chip.** Crunches, the ab roller, the hanging and lying leg raises, and the sit-ups were already tagged abdominals. The chip is how you reach them without typing. Standing leg swings stay what they are.
- **Sumo Squat.** Weight and reps, wide stance, toes out. The photo is the same stance as the plié dumbbell squat. Searching "somu squat" finds it.

## [1.10.21] - 2026-12-07

Storage schema **v7**, unchanged from the release before Weird walking.

### Removed

- **Weird walking is off the main app.** The work is on the `weird-walking` branch. Plans and logged workouts are unchanged.

## [1.10.20] - 2026-12-04

Storage schema **v8**, unchanged.

### Fixed

- **The next walk row shows after the first.** The phone was keeping the first banner and swallowing the next one. The next row now clears that banner and shows on its own, including while GRam is in the background.

## [1.10.19] - 2026-12-04

Storage schema **v8**, unchanged.

### Fixed

- **The second walk row notifies while GRam is in the background.** A home-screen web app does not run for that row, and labeling the banner made the iPhone replace the first one without showing it. Each later row is now a banner the phone can show on its own.

## [1.10.18] - 2026-12-04

Storage schema **v8**, unchanged.

### Fixed

- **Resume stays on the screen.** Coming back to a walk that is already going no longer pushes the Resume button past the right edge.
- **A later row still notifies while another app is open.** The iPhone freezes GRam in the background, so the page itself never got to raise those banners. Each remaining row is now sent to the phone at its minute.

## [1.10.17] - 2026-12-04

Storage schema **v8**, unchanged.

### Fixed

- **Every walk row gets a notification.** The iPhone was keeping the first banner and then refusing the rest. Each row replaces that banner with its own.
- **Time, slope, and speed share the row.** Each field is wide enough to read, and Remove still fits beside them.

## [1.10.16] - 2026-12-04

Storage schema **v8**, unchanged.

### Fixed

- **An iPhone shows the walk banner while another app is open.** The last build asked for a notification the phone rejects, so nothing appeared, including after coming back. The banner is now the plain one iOS accepts, and a failed attempt is tried again.

## [1.10.15] - 2026-12-04

Storage schema **v8**, unchanged.

### Fixed

- **A walk notification shows while another app is open.** The banner was waiting until GRam came back to the front. The service worker shows it at the minute the treadmill should change.

## [1.10.14] - 2026-12-04

Storage schema **v8**, unchanged.

### Changed

- **Time and slope take less of the walk row.** Speed gets the wider field, in the editor and in the summary table.

## [1.10.13] - 2026-12-04

Storage schema **v8**, unchanged.

### Changed

- **A walk row sets its own time.** Slope, speed, and remove sit beside that duration. Under the rows, a table shows each stretch as its start–end, speed, and slope.

## [1.10.12] - 2026-12-04

Storage schema **v8**, unchanged.

### Fixed

- **A walk cue arrives at its minute, not when the app is opened again.** Coming back no longer buzzes for a change that already passed. The clock continues from the saved start, including after the app was closed, and My week shows that time with Resume.
- **Another app in front no longer freezes the walk.** The phone keeps a quiet once-a-second tick playing so the notification can still fire on time.

## [1.10.11] - 2026-12-04

Storage schema **v8**, unchanged.

### Changed

- **A walk row is its minutes from the start.** Time, slope, speed, and remove sit on one line, labelled `0–10 min` rather than part numbers. Changing a time recalculates every row after it.
- **The incline and speed cue still fires when another app is open.** Starting the walk keeps the page from being frozen, and each change is a phone notification with a vibration.

## [1.10.10] - 2026-12-04

Storage schema **v8**, unchanged.

### Fixed

- **Starting Weird walking no longer blanks the app.** The walk screens imported a footer that is not part of this build, so opening one threw and the screen went black.

## [1.10.9] - 2026-12-04

Storage schema **v8**. Upgrading adds an empty walk; every plan and logged set is kept.

### Added

- **Weird walking.** One optional walk, added from the bottom of My week, sitting above the days. Each part is a time, a treadmill incline, and a speed. The length is the sum of the parts. Starting asks you to set the treadmill timer at least that long, then runs one clock for the whole walk and notifies you — with a buzz, where the phone allows it — each time the incline and speed should change, until the walk finishes.

## [1.10.8] - 2026-12-01

Storage schema **v7**, unchanged.

### Fixed

- **Finishing a workout with nothing recorded no longer depends on a popup.** That dialog sat
  too high to reach. Finish now returns to My week, where the open workout is a card in the
  list with Finish and Keep going.

## [1.10.7] - 2026-11-26

Storage schema **v7**, unchanged.

### Fixed

- **A workout with nothing recorded can be finished.** Finish treated that as a refusal and
  only offered to discard, so a session opened by mistake stayed in progress. Finishing now
  ends it and drops it, rather than saving an empty workout to the log. The buttons also sit
  above the home indicator, where a tap is a tap.

## [1.10.6] - 2026-11-26

Storage schema **v7**, unchanged.

### Fixed

- **Opening a workout no longer blanks the app.** The session screen was rendering a footer
  component that exists only in unfinished local work, so the build that shipped had nothing
  to render there. React threw, the whole screen went black, and reopening landed on the same
  workout and threw again. The footer is back to the bar that actually ships.

## [1.10.5] - 2026-11-25

Storage schema **v7**, unchanged.

### Fixed

- **Stopping a timed set early no longer shortens the sets after it.** The stopwatch records
  how long the hold actually lasted, and that number was being treated as a new target, so a
  plank given up at twelve seconds of thirty reset every set still to come to twelve. The
  measured time now stays on the set that was timed. Changing the time on the wheel still
  updates the sets that follow, which is the edit that means "this is what I intend to do next".

## [1.10.4] - 2026-08-21

Storage schema **v7**, unchanged.

### Fixed

- **The screen no longer goes dark during a timed set.** A plank is the one thing in the app
  nobody touches the phone for: it goes on the floor, you get into position, and for the next
  minute the device sees no input at all — which is exactly the condition a screen timeout is
  waiting for. So the display dimmed mid-set and locked, over the one number the app had no
  other way of telling you.

  The display is now held on for as long as a clock is actually running, and released the
  moment it stops: when the set is recorded, when it is stopped early, and when the rest
  countdown reaches zero. A rest bar left undismissed cannot keep the screen lit for the rest
  of the workout.

  Where a browser has no wake lock, or refuses one, nothing changes and nothing breaks — the
  timer was never tied to the screen, so it still keeps correct time either way.

- The rest bar stopped repainting itself four times a second after the countdown had finished.
  It sat there redrawing unchanged text until it was dismissed.

## [1.10.0] - 2026-08-18

Storage schema **v7**, unchanged.

### Changed

- **"Unspecified" no longer means male.** Sex is optional in the profile and Unspecified is a
  real answer, but it was handled as a missing one: choosing it set the body figure to male. So
  the single option a person picks in order not to be assumed about produced exactly that
  assumption, and did it silently.

  Exercise pages now split the figure evenly across the catalog, 457 female and 439 male,
  assigned from the exercise id. The bench press is always drawn the same way, and half the
  catalog is a woman. It is a pure function of the id, so it survives a reinstall, a new phone
  and a restored backup with nothing stored to remember it.

### Added

- **A body figure control in Profile**, separate from sex. Which of the two figures the Body tab
  draws is a rendering preference, not a statement about the person, and someone who declined to
  give a sex still gets to choose it. It used to be inferred and overwritten.

## [1.9.4] - 2026-08-18

Storage schema **v7**, unchanged. An audit release: no new features, six defects found by
attacking the app rather than using it, and 108 new tests so none of them comes back.

### Fixed

- **A single malformed row could make the app open blank.** The load-time check confirmed that
  plans and sessions were arrays and trusted everything inside them. One session with no
  `entries` key takes out History, the body map, the milestone strip and the backup summary at
  once, because each walks every session on launch, so the failure is an empty app with the
  training sitting intact on disk behind it. Validation now goes all the way down and repairs
  towards a default rather than dropping. A set with a readable exercise and a moment it
  happened always survives. Only two things are ever discarded, because there is provably
  nothing in them to keep: a row that is not an object, and an exercise entry with no id.

- **A device with no storage left could not load, and could lose a workout silently.** Before a
  migration the app stashes a verbatim copy of the old data as insurance. If that write failed
  the error escaped, rehydration was abandoned, and the app started empty. It is now
  best-effort. In the other direction, a failed save of the live data now deletes those copies
  and tries again, which is the right order of sacrifice: the copies insure against a bad
  migration, and the live blob is this week's training.

- **Erase all data left a copy behind.** Those same pre-migration copies held the plans, the
  workouts, the name and the body weight. The button says the data is deleted from this device,
  so it now is.

- **The milestone strip ignored the unit setting.** Someone using pounds, which is the default,
  read "480 kg" at the top of History and "1,058 lb moved" on the workout card underneath it.
  Same number, two units, one screen. The thresholds are still counted in kilograms so that
  switching units can never promote or demote anyone; only the label converts.

- **A new exercise started at 44.1 lb.** The seeded set was a flat 20 kg, which is a round
  number in one unit and a conversion artefact in the other. It is not a weight any gym
  produces, and it was not even a row on the pound wheel, so opening that wheel and pressing
  Done changed it. A pounds user now gets 45 lb, the bar, and a kilograms user still gets 20 kg.

- **Two ways to end up with a workout that claims nothing.** Finishing a session in which
  nothing was recorded saved a row reading "0 sets"; un-ticking a set in the history editor left
  a row that counted for nothing, stayed in the editor forever, and got copied by the next
  Add set. Both now follow the same rule the rest of the app does: a set in the log is a set
  that happened.

### Changed

- The em dash is gone from every string in the app.

## [1.9.3] - 2026-08-18

Storage schema **v7**, unchanged.

### Added

- **A bar telling you to switch browser, when the one you are in cannot install the app.**
  Installing GRam means Add to Home Screen, and that menu item exists in exactly two places:
  Safari on iOS and Chrome on Android. Open the link in Firefox, Samsung Internet, or the
  webview inside Instagram or LinkedIn, which is how a shared link usually gets opened, and the
  item is simply absent. The page works, it tells you to add it to your home screen, and nothing
  you tap does that.

  On Android the bar has a button that opens Chrome outright, via an `intent://` URL naming the
  package, with a fallback for a phone that has no Chrome installed. On iOS it can only say the
  words, because **no link can open Safari**: every iOS browser is Safari's engine in a different
  coat and Apple ships no public scheme for it. So it says tap Share, then Open in Safari, and
  puts the address on screen and on the clipboard.

  This is also why the QR code holds a plain `https://` URL and not the Android intent: that
  string is unreadable rubbish to an iPhone, and one code has to serve both.

## [1.9.2] - 2026-08-18

Storage schema **v7**, unchanged.

### Changed

- **Erase all data now asks you to type your name.** It already asked yes or no, and two buttons
  are enough for a mistap. They are not enough for a decision made in three seconds, and this is
  the only thing in the app with no undo: no server copy, no bin, nothing but whatever backup you
  last exported. So the dialog now holds Erase shut until you type the name from your profile.
  Case and stray spaces are forgiven, because the point is to prove the act was deliberate, not
  to set a spelling test. If you never entered a name, the word is ERASE.

## [1.9.1] - 2026-08-18

Storage schema **v7**, unchanged.

### Added

- **A QR code at the bottom of Profile.** There is no store listing to point anyone at, so
  sharing GRam has meant reading a URL out loud, which does not work across a gym floor. Now you
  hold up the phone. Under it sits the address in text, tappable, for anyone who would rather
  type it.

  The grid is generated at build time by [`scripts/build-qr.mjs`](scripts/build-qr.mjs) and
  committed as data, so no QR library ships in the app and nothing is encoded at runtime. The
  encoder's output was checked module for module against the `qrencode` reference
  implementation. It is drawn black on white on every theme, because that is the only thing a
  scanner will read.

### Changed

- **The weight wheel counts in fives above 40 kg.** One row per kilogram up to 300 was 301 rows,
  and the wheel opens on the last value used, which is nothing the first time an exercise is
  logged. Reaching a working weight from there was most of the scrolling anyone did in this app.

  Fine resolution stays where it is real: dumbbells come in 2 kg steps, and 12 against 14 kg is
  a decision. Above that the load is a barbell or a stack, both of which move in fives anyway.
  In pounds the changeover is 90, roughly the same forty kilos, and every plate combination on a
  45 lb bar already lands on a multiple of five. 93 rows instead of 301, and 205 instead of 661.

  Nothing already recorded changes. A set logged at 42 kg still reads 42 kg; only reopening its
  wheel and pressing Done rounds it.

## [1.9.0] - 2026-08-11

Storage schema **v7**, unchanged.

### Added

- **A workout in progress now shows in History, and can always be found again.** It was always
  saved: every set is written to storage the instant you tick it, and always has been. What was
  missing was any way to see that. History listed finished workouts only, so closing the app
  mid-session and coming back to that tab showed no trace of the sets you had just recorded,
  which reads exactly like the app having thrown them away.

  Three changes. History lists a live workout from its first recorded set, marked IN PROGRESS,
  saying how many sets are already safe, and tapping it goes back to the workout. The offer to
  resume is now derived from the workouts themselves rather than from the separate pointer that
  named the live one. That pointer can go missing on its own, through a crash between two
  writes or a backup restored from a phone that was mid-session, and losing the bookmark used to
  mean losing the way back to training that was sitting on disk intact. And a workout left open
  on an earlier day is closed on the next launch, dated to the last set actually recorded in it,
  so nothing sits marked IN PROGRESS for a week and its sets reach the log that counts them.

  A stale workout with nothing recorded in it is dropped, which is the line `endSession` already
  draws: everything in it is a target copied off a plan, never a result. No recorded set is
  removed on any of these paths.

- **A feedback box in Profile.** There is no account here, no crash reporting and no analytics,
  which is the point, and it also means a bug on your phone is invisible unless you say so.
  Write a note and it reaches the maintainer.

  It sends the message and the app version. Not your name, not one logged set, not a device id,
  and the card says so above the button. No email address appears anywhere in the app: the
  destination is configured server-side at the host, because anything compiled into the bundle
  is a file anybody can download and no amount of encoding changes that.

- **Muscle tags open that muscle.** Tapping Chest or Triceps on an exercise now lists every
  exercise that muscle is the *target* of, best first: the narrow question the tag asks. The
  wider "everything that involves the chest somewhere" is still what typing "chest" gives you.

### Changed

- **The exercise picker is a switch, not a tally.** Tapping a row twice used to add the exercise
  twice, and a third tap made three, so an uncertain double-tap, which is what anyone does when
  they are not sure the first one registered, quietly put the same lift in the plan twice. The
  tick is now read from the plan itself, and tapping a chosen row removes it. An exercise you
  have already recorded a set of shows a padlock instead and stays: that is the one place a
  mis-tap in a list of nearly nine hundred near-identical rows could delete training that
  actually happened.

- **The stopwatch moved away from the record button.** It sat a thumb's width from the tick, so
  the two most consequential buttons in the app, "measure this set" and "this set happened",
  were neighbours with nothing between them. It now sits beside the seconds field it writes to.

- **The timer beeps three times, with three different sounds:** pressing Start, the five-second
  lead-in expiring, and the set ending. The middle one is the one that matters: by then the
  phone is on the floor and there is no other way to know the clock has started. Rising means
  started and falling means finished, so a beep heard face-down says which one it was.

- **Glutes: the barbell hip thrust is no longer the first recommendation.** Found by the 1.9
  review of `src/catalog/recommended.ts`, and the first pick this app has demoted rather than
  refined. It was first on the strength of peak tension at full hip extension and a large EMG
  advantage, both still true, but the conclusion drawn from them was not. Nippard's glute
  ranking now places the barbell hip thrust in B tier and names the walking dumbbell lunge best
  overall, and the controlled trial comparing nine weeks of squatting against nine weeks of hip
  thrusting found similar glute growth from both despite the activation gap. The dumbbell
  reverse lunge takes first place; the Romanian deadlift keeps second.

## [1.8.0] — 2026-08-09

Storage schema **v7** — unchanged.

### Added

- **Bench angles.** Fifty-one exercises are named for a slope and not one of them says what the
  slope is. "Incline Dumbbell Press" and "Incline Dumbbell Curl" are both inclines and they are
  not the same bench — 30° against 45–60° — and setting a press at 45 quietly turns a chest
  exercise into a shoulder press. The angle now shows as a chip in the catalog, on the line
  under the exercise name in a plan or workout, and in full on the exercise page with a sentence
  on why that angle and not another.

  Three senses of "incline" live in the catalog and only one is a bench you can tilt. Press-ups,
  the cable pushdown and the treadmill walk deliberately say nothing, because a confident
  "about 30°" on a press-up is worse than silence.

- **A stopwatch for held sets.** Planks, wall sits and dead hangs are the only sets you cannot
  count after the fact. Tapping the stopwatch on a timed set gives five seconds to get into
  position, counts the hold down on a face big enough to read from the floor, and beeps at the
  end — two tones and a buzz, because by then you are not looking at the screen. Finish early
  and it records what you actually held.

  The clock is anchored to a timestamp, never to a tick count, so a throttled tab or a sleeping
  phone cannot make the recorded time wrong.

### Fixed

- **The wheels stop on a number, not between two.** The library asks for this and
  react-native-web drops the request: measured on the rendered scroller, `scroll-snap-type` was
  `none`, so a flick coasted to wherever friction ran out and the highlight sat across two
  values. Snapping is now applied as CSS, which lets the browser end the momentum on a row
  rather than yanking it back onto one afterwards.

## [1.7.0] — 2026-08-09

Storage schema **v7** — unchanged.

### Changed

- **The theme picker is a field, not a list.** Nine palettes sitting open took **769px on an
  812px phone** — a whole screen, and a third of the Profile page, for a setting most people
  touch twice. It is now the same control as date of birth, height and weight: one line saying
  what is selected, and a sheet behind it. **The card is 138px and the page lost 631px.**

  Choosing applies **on tap** — no Done button. This is a choice you make by looking at it, and
  confirming something instantly reversible is a tax on trying the next one.

  Because each change restarts the app, the sheet **comes back open** on the far side. Without
  that, seeing a second colour would cost scrolling back, opening the field and tapping again;
  with it, browsing the nine is one tap per look. Verified: Mocha then Lemon, one tap each.

### Added

- **A shared `Sheet`.** The date picker and the wheel field had grown identical copies of the
  same chrome — backdrop, rounded top, header rule, close button — and the theme picker would
  have been a third. Three copies is where a shared component stops being speculative.

## [1.6.0] — 2026-08-08

Storage schema **v7** — unchanged.

### Added

- **Three new themes.** **Mocha** — espresso, crema and a latte accent; the warm dark the
  shortlist had been missing since it was pruned to eight cool palettes. **Lemon** — pale citrus
  paper and rind green, the brightest thing here. **Canadian** — flag red on white, a novelty and
  it knows it.

  Two of them needed a real compromise to work, and both are recorded next to the palette. Mocha
  cannot use a caramel accent, because caramel lands within twenty degrees of the warning colour
  and "well done" cannot look like "your data is at risk"; the accent is the palest thing in the
  set instead, separated by lightness. Canadian has the same problem in sharper form — its accent
  *is* red, and so is danger — so danger drops to a much darker crimson.

  Lemon's accent is not lemon yellow, and cannot be: a saturated yellow will not clear 3:1
  against any ground pale enough to read as lemon. The citrus is in the paper, which is most of
  the screen anyway.

### Changed

- **Midnight is the default again.** Carbon held it for one release on a battery argument — a
  black pixel on OLED is a pixel switched off — which is true and turned out not to be the whole
  question. Seen on a phone rather than reasoned about, the navy is the one that looks like this
  app. Carbon is one tap away.
- **Blueprint and Platinum are retired.** Blueprint's cyan accent was a close relative of the
  cold end of the heat ramp, leaving the body map less room than any other palette to separate
  "barely trained" from "untrained". Platinum was a second cool, neutral light theme sitting next
  to Chalk — a variation rather than a choice. Both are in the git history.

  Anyone who had one selected is moved to the default on next launch rather than left pointing at
  a theme that no longer exists.
- **The cover after a theme change carries the logo again.** A blank coloured screen for half a
  second read as a glitch. What stays gone is the 1.8-second brand delay, so it is a blink rather
  than a relaunch — and it still comes back to the same scroll position.

### Fixed

- **A write that could land before the store had loaded.** The version log — the one thing that
  writes purely because the app opened — fired at root mount, before the persisted blob finished
  loading, flushing the store's empty initial state over the real file. Hydration put it back a
  few tens of milliseconds later, which is what made it invisible; an app killed inside that
  window would have come back empty. It now waits for hydration.

## [1.5.2] — 2026-08-08

Storage schema **v7** — unchanged.

### Fixed

- **Changing the theme no longer plays the logo screen or throws you back to the top of
  Profile.** The palette change still restarts the app — it has to, the stylesheets are built at
  import — but the restart now carries two things across it: that it was deliberate, and where
  you were. You land back on the picker you just tapped, at the same scroll position, with no
  brand moment in between. It reads as a repaint rather than a relaunch.

  The cover is still drawn, because the store rehydrates asynchronously on this path too and
  without it the page paints defaults for a frame. It is just the background colour with nothing
  on it, and it lifts the moment the store is ready instead of waiting out the full 1.8s.

  A cold start is unchanged: logo, brand moment, top of the page. The note is deleted the
  instant it is read, so a manual refresh later never inherits a scroll position nobody asked
  for.

## [1.5.1] — 2026-08-08

Storage schema **v7** — unchanged.

### Fixed

- **The app opened with a navy flash and installed with a navy splash.** `index.html` and
  `manifest.json` still described the old Midnight default after Carbon took over — and those
  are the one paint no JavaScript can reach, because they are what the browser shows before the
  bundle runs and what the PWA install screen uses. Both now say Carbon, and a test keeps them
  matching `DEFAULT_THEME`.

## [1.5.0] — 2026-08-08

Storage schema **v7** — unchanged.

### Changed

- **Set weight and reps are wheels, everywhere a set is edited** — the workout screen, the plan
  editor and the history correction page. Tapping a number opens the same sheet the Profile
  fields use; the row itself states the value, so a session reads at a glance without opening
  anything.

  The number boxes were wrong in both directions in a gym. Tapping one raised a keyboard over
  the bottom half of the screen, which is exactly where the rest of the set table is, and the
  stepper beside it took eight taps to get from 60 to 80 kg. A wheel is one gesture for either.

  Time and distance moved too, on the same reasoning.

  **The wheels count in whole numbers.** Half-kilo and 2.5 kg jumps are what plate maths
  produces, but offering them makes the wheel two and a half times longer to scroll for a
  resolution nobody logs at. Anything already recorded at 82.5 kg keeps that number and still
  displays it — the wheel only snaps to the nearest row if you actually open it.

  **One thing is genuinely lost:** a number can no longer be cleared back to blank once set.
  There is no gesture on a wheel that means "unset". A set that has never been filled in still
  shows a dash rather than a made-up zero.

## [1.4.12] — 2026-08-08

Storage schema **v7** — unchanged.

### Fixed

- **The wheel opens on your value.** The known limitation from 1.4.6 is gone: height opens at
  180, not 120, and weight at 176, not 66.

  The patch was there all along and never ran. It was driven by `requestAnimationFrame`, and a
  page that is not compositing frames — a backgrounded tab, an installed app the moment before
  it is brought forward — never fires one. So the fix looked impossible when it was only
  unobserved. Timers run either way.

  Worth recording what the library does here, because it nearly hid this: it *has* a mount-time
  correction for exactly this bug, gated to `Platform.OS === 'ios'`, and its other correction
  path skips when the list's recorded index already matches the wanted one — which it does,
  because `contentOffset` was passed and the library believes it worked. Only the DOM disagrees.

## [1.4.11] — 2026-08-08

Storage schema **v7** — unchanged.

### Added

- **Every exercise says how much of it you have done.** A chip on each row of the catalog and
  the picker — "3 sets", "24 sets" — and a total beside the History heading on the exercise
  page, which the forty-row list could not show. Nothing appears on an exercise you have never
  recorded; a badge on all 896 would be noise.

  Counted in sets, the unit the rest of the app reasons in. A session count would call one
  warm-up set and five working sets the same amount of work.

### Fixed

- **The completed-exercise tick was invisible on the light themes.** One more hardcoded
  near-black label, in a double-quoted attribute the first sweep for them missed.
- **Four dependencies were missing from THIRD-PARTY-NOTICES.md** — the wheel picker,
  expo-device, expo-localization and expo-updates. All MIT or Expo's own, all permissive, but
  MIT requires the notice to travel with the software, so the omission was a licence breach
  rather than an untidy file. A test now fails the suite when a dependency is not listed, with
  the right version, so this cannot drift again.

## [1.4.10] — 2026-08-08

Storage schema **v7** — unchanged.

### Fixed

- **"leg raise" answered with Standing Calf Raises.** A search counted as a search *for a
  muscle* if any one of its words named one, so "leg raise" read as "legs" and switched the
  list into recommendation order — putting the two exercises recommended for calves above every
  actual leg raise. The same hit "calf raise", "leg press", "chest press" and "back squat".

  Now every word has to name a muscle for the query to count as one. Typing a bare "chest" or
  "legs" still opens with the recommendations, which is the point of typing a muscle instead of
  a movement.

## [1.4.9] — 2026-08-08

Storage schema **v7** — unchanged.

### Changed

- **The plan editor's day chips fit on one row.** At full padding the last day or two wrapped,
  and a week broken across two lines reads as a five-day week with an afterthought. Same
  compact chips My week already uses; all seven now span 271px of a 375px screen.

## [1.4.8] — 2026-08-08

Storage schema **v7** — unchanged.

### Added

- **Eight themes, and a picker that works.** The palettes have existed since 1.4.5 but nothing
  read them — every colour in the app came from a single hardcoded object. Profile > Look now
  offers all eight, each row painted in the palette it is offering rather than described in
  words. Carbon stays the default.

  The chosen theme is resolved at import, before the first stylesheet is built, which is why it
  paints correctly from the first frame with no flash. The cost is that *changing* it reloads
  the app — the stylesheets were already built and cannot be repainted in place. Nothing is
  lost; the card says so before you tap.

  The choice is stored in settings, so a backup carries it to a new phone, and mirrored into a
  small `gram-theme` key that can be read synchronously at launch. `useThemeSync` reconciles
  the two after a restore.

### Fixed

- **Filled buttons were unreadable on the light themes.** Every solid accent button hardcoded a
  near-black label, which is right on Carbon's bright green and invisible on Chalk's dark one.
  Palettes now carry `onAccent` and `onDanger`, and a test holds every theme to 4.5:1 on both.
- **The page frame ignored the theme.** The html background, `theme-color` and `color-scheme`
  were pinned to the old navy in `index.html`, so a light theme came out as a white app in a
  navy surround with dark scrollbars. All three are now set from the palette at launch.

### Changed

- **Profile is reorganised.** Name and body were two cards with a heading, a paragraph and a
  border between your name and your height; they are now one. The note under the measurements
  says where they go — "They stay on this machine. Nowhere else." — instead of what they are
  for. The settings then run cheapest-to-decide first: Units, Rest timer, Look, Backup and
  transfer, About.

## [1.4.7] — 2026-08-08

Storage schema **v7** — unchanged.

### Changed

- **The wheels are behind a field instead of sitting open on the page.** Two wheels showing at
  once made the Body card mostly wheel — about 200px each. Height and weight are now one-line
  fields reading "180 cm" and "176 lb"; tapping one opens the wheel in a sheet, and the choice
  is committed on Done rather than as the wheel turns. The field is **43px** where the wheel was
  202.

  It also puts the current value somewhere legible, which matters while the wheel still opens on
  its first row: the field says what is set even when the wheel does not.

  The same field is what the set rows will use — a dozen open wheels on a workout screen would
  turn one screen of work into six.

## [1.4.6] — 2026-08-08

Storage schema **v7** — unchanged.

### Fixed

- **The height and weight wheels move again.** As shipped in 1.4.5 they did not respond to a
  drag at all in the installed app, which made both fields unusable — worse than the typed
  fields they replaced. They are now built on
  [@quidone/react-native-wheel-picker](https://github.com/quidone/react-native-wheel-picker)
  (MIT), which scrolls a real browser scroll container, so dragging is the browser's job rather
  than something the app has to win from it.

  **Known limitation:** the wheel opens on its first row rather than on your current value, so
  you may have to scroll to it. The cause is a react-native-web quirk — the same one that broke
  two hand-written versions before this — and it is not solved yet.

### Removed

- The hand-rolled wheel and its gesture arithmetic. Two implementations, neither of which worked
  on the web: one could not be positioned, the other could not be dragged because a browser
  claims a vertical touch drag for page scrolling before React Native's responder system is
  consulted.

## [1.4.5] — 2026-08-08

Storage schema **v7** — unchanged.

### Changed

- **Height and weight are set with a scroll wheel.** They were typed fields with a stepper, and
  both were wrong for a number you change twice a year: typing raises a keyboard over half the
  screen, and stepping takes forty taps to get from 80 kg to 100. A wheel reaches anything in
  one flick, opens on the value already stored, and cannot produce a number that is not on the
  list. Arrow buttons sit alongside for nudging one row, and for mice.

  The weight wheel is built in whichever unit is on screen and converted back to the kilograms
  everything is stored in — switching units rebuilds it and the marker lands on the equivalent
  row, not the same row number.

## [1.4.4] — 2026-08-08

Storage schema **v7** — unchanged.

### Changed

- **Date of birth is picked, not typed.** It was a text box asking for `YYYY-MM-DD` that kept
  whatever you gave it — the wrong separator, the American order, a typo'd year, all
  indistinguishable from a real answer, so a mistyped birthday quietly produced a wrong age. Now
  three taps: year, then month, then day, with only the days that month actually has and 29
  February offered only in leap years. The field reads "14 June 1990" rather than a stored
  string, since `1990-06-14` is ambiguous to half the world.

  Not a month grid, deliberately. A birthday is decades back and reaching 1990 by paging a
  calendar means four hundred months; every platform that has thought about it opens on a year.

- **The seven weekday buttons on My week fit one row.** Sunday was wrapping onto a line of its
  own, which made a seven-day week read as a five-day one at a glance.

## [1.4.3] — 2026-08-08

Storage schema **v7** — unchanged. **Nothing in the app looks different yet** — this adds the
palettes and the checks on them, not the switching.

### Added

- **Eight candidate themes** in [src/ui/themes.ts](src/ui/themes.ts), with **Carbon** — true
  black — set as the intended default in place of Midnight. On the OLED panel in almost every
  recent phone a black pixel is switched off, and a workout screen is mostly background held
  awake for a whole session, so it is the one option here with a measurable argument behind it
  rather than only a visual one.

  Dark: Carbon, Midnight, Graphite, Blueprint, Neon. Light: Chalk, Platinum, Logbook. Two more
  were drawn and cut — Iron, the charcoal-and-safety-orange every lifting app converges on, for
  sitting too close to Carbon and Graphite; and Ember, the warm dark, which went with it.

- **Automated checks on every palette**, because judging colour from hex codes does not work.
  They caught real faults: text at 2.9:1 against its own background, an accent and a warning
  twenty-four degrees apart in hue, ramps whose adjacent steps were within 1.1:1 — close enough
  that two different training loads drew the same colour on the body map — and a heat ramp whose
  hottest step was the same lime as the accent, so a hammered muscle looked like a button.

## [1.4.2] — 2026-08-08

Storage schema **v7** — unchanged.

### Fixed

- **The "last 7 days" figures counted one weekday twice.** The window was 168 rolling hours, so
  asked on a Friday evening it still reached back past *last* Friday morning — and anyone who
  trains on a fixed weekly schedule saw that day counted twice and a week that looked heavier
  than it was. It is now seven calendar days ending today: on Friday, Saturday through Friday,
  each weekday exactly once. Built from calendar components rather than by subtracting hours, so
  it lands on real midnight through daylight saving. Affects the Body page and History.

### Changed

- **Backups are about 57% smaller** — 7.4 MB down to 3.2 MB for a decade of training at three
  workouts a week — with byte-identical data. The files were pretty-printed on the reasoning
  that a person might open and read one; at seven megabytes that stopped being true, and any
  editor or `jq .` formats it on demand. The folder archive's yearly shards are compact too; its
  manifest stays indented, being small and the one file anyone actually opens.

## [1.4.1] — 2026-08-08

Storage schema **v7** — unchanged.

### Removed

- **The paragraph under the unit buttons on Profile.** It explained that weights are stored in
  kilograms and that switching never rewrites your history — true, and worth knowing once, after
  which it was a paragraph living under two buttons forever. The behaviour is pinned by a test
  instead of described in the UI.

## [1.4.0] — 2026-08-08

Storage schema **v7** — unchanged. First release reviewed end to end for public use.

### Changed

- **Recommended picks re-reviewed for the 1.4 series.** Two changed, both because the catalog
  gained the better movement this release:
  - **Abdominals** — the ab wheel rollout replaces the bicycle crunch as the second pick. It
    loads the abs in the lengthened, overhead position and scales by how far you roll, which is
    the pair of criteria this list weights above activation. The bicycle topped the ACE study,
    but that measures one set rather than months, and it has nowhere to go once you can do it.
  - **Adductors** — the Copenhagen plank replaces band hip adductions. The band version is a
    warm-up with no way to progress; the Copenhagen has actual trial evidence behind it
    (Harøy 2019, Ishøi 2016) and scales from bent knee to straight leg to added weight.
  - **Quadriceps** was reviewed and left alone, but its reasoning is now written down, including
    why the new Bulgarian split squat was considered and not taken.

### Added

- **Tests for everything shipped in the 1.3 series that had none**: the backup warning, the
  birthday greeting, the plan review page, deleting a plan, the plan-card buttons, and the whole
  Profile screen — including "Erase all data", which had no coverage at all despite being the
  one irreversible action in the app. 74 new tests; 1,263 in total.

- **A plan untouched for four weeks gets a mark, and the mark opens a page about that plan.**

  The calendar is only what makes the app look. "You have not changed this in two months" is true
  of plenty of good programmes, and telling someone to change something that is working is bad
  advice with a timer attached. So the page does not argue from the date — it reads the sets
  logged **since the plan was last edited** and reports, per exercise, whether the weight has
  actually moved:

  - **Still working** — the lift is climbing. Said out loud, first, because on some visits the
    most useful thing this page can do is tell you to change nothing.
  - **Not moving** — same weight across every session. This is the one worth acting on, and it
    is where other exercises for the same muscle are offered. They open the how-to rather than
    editing your plan; swapping in a movement sight unseen is how people end up doing an
    exercise they cannot do.
  - **Going backwards** — deliberately *not* offered alternatives. A falling lift is usually a
    recovery problem, and a new movement would hide the signal rather than answer it.
  - **Not enough recorded** — fewer than three sessions. Too little to draw a line through,
    which is not the same as no progress and is never reported as such.

  A kilo of slack either way keeps plate noise from being read as a trend, and the mark uses the
  amber "worth a look" colour rather than the red used for the backup warning — nothing is at
  risk here, and spending the same alarm on both teaches people to ignore the serious one.

## [1.3.17] — 2026-08-08

Storage schema **v7** — unchanged.

### Changed

- **A plan card on My week has one button now: Start.** Tapping the card itself opens the
  editor, as it always did, so a card that is already a link did not need a button saying so.
- **Deleting a plan moved to the bottom of the plan's own page**, below "+ Add exercise", behind
  a confirmation that names the day and counts what goes with it. You make that decision having
  scrolled past everything in the plan, rather than from a red button on a list.
- **The rest-timer card is one row** — the three presets and the stepper together, with a single
  short line under them. It was the tallest card on Profile for a setting most people set once.

### Removed

- **Copy, from the plan cards.** It made an unnamed duplicate on a day that already had a plan,
  which is awkward to undo and was almost never what anyone meant.

## [1.3.16] — 2026-08-08

Storage schema **v7** — unchanged.

### Added

- **A greeting on your birthday, by name.** Appears only if you have filled in a date of birth,
  which the app already asks for to work out your age; nothing new is collected and nothing
  leaves the device. A leap-day birthday is greeted on 1 March in common years — once every four
  years is the literal reading and the unkind one.

### Removed

- **The per-muscle chips on History's "Last 7 days" card**, matching the workout rows below it.
  The three counts above them — workouts, effective sets, muscles hit — say the useful part.

## [1.3.15] — 2026-08-08

Storage schema **v7** — unchanged.

### Removed

- **The list of every version this device has run, and the system line, from Profile › About.**
  Both were written during the app-icon problem, when nobody could establish which build anyone
  was on. The single Version line answers that; the log was a growing list nobody read after the
  week that prompted it, and the OS string told you something about your own phone you knew.
- With them goes `readDeviceProfile`, which read the phone's model, OS, locale, region and time
  zone. Nothing acted on any of it any more, and reading a device's identity for no reason is
  not a thing to leave lying around in an app whose whole pitch is that your data stays put.

## [1.3.14] — 2026-08-03

Storage schema **v7** — unchanged.

### Added

- **A warning across the top of the app when a backup is overdue.** Backups are manual, there is
  no server and no account, so everything since the last export lives in one browser's storage —
  clear the site data or lose the phone and it is gone with no copy anywhere. Nothing said so
  before it happened.

  Not a real push notification, deliberately: nothing can wake a closed offline web app, and
  asking for notification permission to say "back up your data" would spend the one prompt most
  people refuse on the dullest thing the app could say. It interrupts where interrupting is
  free — at the top of the app, whenever it is open. Dismissing hides it until the next launch,
  not for good.

### Changed

- **A backup is now overdue after a week, not forty-five days.** Six weeks of unsaved training is
  most of a training block, which was never a sensible amount to risk. The Profile card and the
  new banner read the same threshold, so there is one definition rather than two that drift.

## [1.3.13] — 2026-08-03

Storage schema **v7** — unchanged.

### Changed

- **The rest-timer setting is three presets instead of five** — 45s, 1:00 and 1:30 — with the
  stepper beside them for anything else. Five buttons was a menu to read rather than a shortcut
  to tap, and the two long ones were rarely the answer.

## [1.3.12] — 2026-08-03

Storage schema **v7** — unchanged.

### Added

- **Swipe the full-screen photo.** Sideways moves between the start and finish frames, up or
  down closes it — no aiming at a button with one hand mid-set. Only while the photo is fitted
  to the screen: once it is zoomed, dragging still pans, because stealing that would make a
  zoomed photo impossible to read. Both directions close, since a viewer that only dismissed one
  way feels broken the half of the time you flick the other. A diagonal drag does nothing rather
  than guessing between paging and closing.

## [1.3.11] — 2026-08-03

Storage schema **v7** — unchanged.

### Fixed

- **Search now finds movements the dataset files under a different name.** "side plank" returned
  everything except the side plank, which is in there as *Side Bridge*; "pec deck" returned
  *Neck Press*; "bicycle crunch" and "inner thigh" returned nothing at all. Fourteen exercises
  carry an alias now.

  These are attached per exercise rather than added to the word-level synonym table, and the
  reason is in [search.ts](src/catalog/search.ts): mapping *plank* to *bridge* globally would
  make a search for planks return glute bridges. A test pins that it does not.

## [1.3.10] — 2026-08-03

Storage schema **v7** — unchanged.

### Changed

- **Milestones moved from Profile to the top of the History page**, where the rest of the
  looking-back lives, and shrank to about two-thirds of its old height — smaller badges, tighter
  rows, and no explanatory line, since it said the same thing every time you read it.
- **History rows are shorter.** The per-muscle chips are gone from each workout card: they were
  the tallest thing in a card whose job is to be scanned, and the same breakdown is one tap away
  on the workout's own page. The exercise list under each card is one line instead of two, and
  the numbers are set smaller. A workout card is **124px** where it used to run past 200.

## [1.3.9] — 2026-08-03

Storage schema **v7** — unchanged.

### Added

- **Seventeen movements the upstream dataset never had**, bringing the catalog to **896**. The
  gap was a consistent one: free-exercise-db is a bodybuilding-era catalogue, exhaustive on
  barbell and machine variations — five sumo deadlifts, eight kinds of dip — and missing almost
  everything bodyweight, isometric or unilateral that is programmed today.
  - Hangs and pulling progressions: **Dead Hang**, **Negative Pull-Up**
  - Unilateral legs: **Bulgarian Split Squat**, **Reverse Lunge**, **Single-Leg Romanian
    Deadlift**, **Nordic Hamstring Curl**
  - Isometrics and core: **Hollow Body Hold**, **L-Sit**, **Wall Sit**, **Bird Dog**,
    **Copenhagen Plank**, **Ab Wheel Rollout**
  - Everything else: **Pike Push-Up**, **Pendlay Row**, **Tibialis Raise**, **Burpee**,
    **Rowing Machine (Erg)**

  Each carries written instructions and a deliberately conservative muscle attribution, since
  those feed the heatmap and the fatigue model. Two judgment calls are recorded in
  [scripts/build-catalog.mjs](scripts/build-catalog.mjs): the dead hang is filed under forearms
  rather than lats, because what ends the set is the grip; and the tibialis raise is filed under
  calves, which is anatomically backwards but lights the right part of the body map, the dataset
  having no shin muscle.

### Fixed

- The exercise-list test counted the catalog instead of hard-coding its size, so growing the
  catalog no longer fails a test that has nothing to do with the change.

## [1.3.8] — 2026-08-03

Storage schema **v7** — unchanged. Documentation only.

### Changed

- **The GitHub repository is now `raminrasoulinezhad/GRam`.** The remote and the link in
  [DEVELOPER_README.md](DEVELOPER_README.md) follow it.

> GitHub keeps a permanent redirect from the old `raminrasoulinezhad/fitram` path, so old clones
> and links keep working — **until something is created at the old name**, which drops the
> redirect for good. Nothing about the rename touches the four identifiers that still say
> `fitram` on purpose; see
> [docs/RELEASING.md](docs/RELEASING.md#names-that-kept-fitram-through-the-rebrand).

## [1.3.7] — 2026-08-03

Storage schema **v7** — unchanged.

### Changed

- **A live workout now orders each group by when it got there.** Finishing an exercise moves it
  to the *bottom* of the finished ones rather than back to its place in the plan, and recording
  a first set moves that exercise to the bottom of the ones under way. The list reads as a
  history: the further up something is, the longer ago you were doing it, and whatever you just
  touched sits directly above the work still to come. Exercises nobody has touched keep the
  plan's order, which is the only meaningful one they have. The three bands — finished, under
  way, untouched — are unchanged.
- An exercise you are part way through is placed by its **first** recorded set, not its latest,
  so working through it does not make the card slide down the screen under your thumb.

### Added

- **Tapping the name of a suggested easier exercise opens its how-to page.** The suggestion is
  only useful if you know what it is, and "Band Assisted Pull-Up" means nothing to most people
  until they have seen it. Reading about it does not swap anything — the Swap button still does
  that.

### Removed

- **The per-muscle `2/6` chips at the top of a live workout.** They were not earning the space.
  `sessionPlannedVolume`, which existed only to compute their denominator, goes with them.

## [1.3.6] — 2026-08-02

Storage schema **v7** — unchanged. Documentation only.

### Changed

- **The app now lives at `https://grambygram.netlify.app`.** The install links in
  [README.md](README.md) pointed at the old auto-generated Netlify subdomain, which stopped
  resolving the moment the site was renamed — all three served a 404.
- Recorded in [docs/QUICKSTART.md](docs/QUICKSTART.md) that renaming the site is what produced
  the current address, since the old auto-generated name is still the worked example there.

> ⚠️ **The rename is a fresh install for anyone already using the app.** Browser storage is
> scoped per origin, so workouts logged against the old address do not follow to the new one,
> and the old home-screen icon now opens a 404. See
> [docs/DISTRIBUTION.md](docs/DISTRIBUTION.md#hosting-it).

## [1.3.5] — 2026-08-02

Storage schema **v7** — unchanged. Documentation only.

### Changed

- **Wrote down where the coach-video list tops out**, in
  [`src/catalog/coaching.ts`](src/catalog/coaching.ts), so the next person does not spend an
  afternoon rediscovering it. The finding: nobody credible makes an Instagram reel about the leg
  press, the leg extension, the seated leg curl, calf raises, the adductor machine, wrist curls
  or neck work — those videos do not exist rather than being hard to find, and widening the coach
  shortlist yielded exactly one extra link. The realistic ceiling is fifteen to twenty exercises;
  getting past it means YouTube, where the same coaches post per-exercise videos and the
  transcripts are public. Also recorded: what each coach is actually good for, and the search and
  retry patterns that work.

## [1.3.4] — 2026-08-02

Storage schema **v7** — unchanged.

### Added

- **The dumbbell bench press gets a video, and the barbell bench press a second one**, both from
  Jeremy Ethier. Eleven exercises now carry a link, twelve videos in all, and three of them —
  bench press, deadlift and barbell row — have the pair originally asked for.

### Fixed

- The approved-coach list had **Alan Thrall under the wrong handle**. He posts as
  `untamedstrength`; `alan_thrall` is somebody else. Nothing linked to it yet, so this was caught
  before it became a wrong link rather than after.

## [1.3.3] — 2026-08-02

Storage schema **v7** — unchanged.

### Added

- **The barbell row gets two coach videos** — Jeremy Ethier on the five steps, and Squat
  University on why the row starts from the bottom of an RDL. Ten exercises now carry a link.

### Notes

- A Squat University reverse-lunge video was **rejected by the file's own bar**: 7.8K likes and
  49 comments, under the ten-thousand and fifty-comment thresholds. Working as intended — the
  point of the thresholds is that they exclude things.

## [1.3.2] — 2026-08-02

Storage schema **v7** — unchanged.

### Added

- **Six more exercises have a coach demonstrating them**: pull-ups, the hip thrust, lateral
  raises and the lat pulldown (both grips), plus a second deadlift video. Nine exercises now
  carry a link, from Jeremy Ethier and Jeff Nippard.
- **Comment counts are recorded alongside likes.** A comment thread is the closest thing to a
  review these links have — a coach demonstrating something badly in front of a hundred thousand
  people gets told so — so it is now part of the evidence stored with every link, and a test
  requires likes and comments to be present or absent together, since both come off the same
  page load.

## [1.3.1] — 2026-08-02

Storage schema **v7** — unchanged.

### Added

- **"Watch it done" — a coach demonstrating the movement**, on the exercise description, opening
  in Instagram. **Four exercises so far**: the barbell squat, the bench press and the deadlift,
  from Jeremy Ethier and Jeff Nippard.
  - **Every link is accepted on evidence that is written into the file**: a named coach from a
    fixed shortlist with a verified account, the post's own caption naming the movement, and
    engagement in the tens of thousands. All three are recorded next to the link, so the next
    person re-checks rather than trusts.
  - **An exercise with no vetted link shows no card.** Coverage runs out fast — the head of the
    catalog is well served, the tail is not served at all — and saying nothing is the right
    answer there.

The reason it is four and not eight hundred is in
[`src/catalog/coaching.ts`](src/catalog/coaching.ts): nobody here can watch a video, so a link
cannot be vouched for by looking at it. It is accepted on the three checkable things above, and
Instagram serves a post's caption and like count only about half the time, so each entry costs
several attempts. This is a start, not a finished list.

## [1.3.0] — 2026-08-02

Storage schema **v7** — unchanged.

### Added

- **"Not there yet?" — an easier way into a movement you cannot do today.** Start a workout with
  pull-ups in it and, before you have recorded anything, the card offers a band-assisted pull-up
  with a line saying what it gives you, and a **Swap** button that puts it in the slot keeping
  the sets the plan asked for. The exercise description carries the whole ladder, each rung
  linking to the published progression it came from.
  - **The suggestion disappears the moment you record a set.** You are doing it; the question has
    been answered.
  - **A swap is refused once anything is recorded.** Those sets say you did *that* exercise, and
    relabelling them would put work in your history you never did.
  - The ladder walks all the way down. A barbell bench press goes to dumbbells, then the floor
    press, then push-ups, then incline push-ups; a clean and jerk comes apart into a power clean,
    a hang clean, a clean pull and a clean deadlift.
  - Swapping to something you have done before opens on **your own last weights**, not the stock
    twenty kilos.

**Why the list is written by hand.** The obvious version — same muscle, same direction, one step
down the catalog's difficulty label — was built and measured first, and it fails on the data. It
produced 291 pairs, every chain one step long, landing on just 60 distinct exercises with
*Bodyweight Squat* offered as the answer for 35 unrelated movements. Worse, the dataset labels
**pull-ups, chin-ups, dips and the barbell bench press "beginner"**, so it said nothing at all
about the four movements people most need a way into. And it produced confident nonsense:
*"instead of a deadlift, try back extensions"*. The numbers are in
[docs/STUDY.md §7](docs/STUDY.md). Every edge in the hand-written list cites a published
progression — Reddit r/bodyweightfitness, NSCA, Catalyst Athletics and others — and an exercise
with nothing listed shows nothing, because saying nothing costs less than saying something wrong.

### Changed

- **Exercise recommendations re-reviewed for 1.3**, as a minor release requires. One pick moved:
  **middle back is now the lying T-bar row**, ahead of the seated cable row. Nippard's back
  ranking crowns the chest-supported row as the best all-around back exercise and puts a
  chest-supported T-bar row in his top five movements overall. The bent-over barbell row drops —
  it tops the EMG comparisons, but the torso is held up by the lower back, and not having to hold
  yourself there is the entire reason the braced version wins. Everything else was corroborated
  and stands.

## [1.2.17] — 2026-08-02

Storage schema **v7** — unchanged. Nothing a user can see changes; this is dead weight going out.

### Removed

- **`src/lib/autoExport.ts`** — 167 lines of File System Access machinery for writing backups to
  a single user-picked file, with the handle kept in IndexedDB. It was superseded by the folder
  archive in `directory.ts` and had sat unused for several releases. The one live function,
  `requestPersistentStorage`, moves to **`src/lib/persistence.ts`**.
- `H1`, `ChipRow` and `Divider` from the UI kit, and `involvementColor` from the body map — all
  four had no callers anywhere, tests included, along with the styles behind them.
- The `export` keyword from six symbols only ever used inside their own module (`bandFor`,
  `LEVELS_PER_BAND`, `sessionYear`, `ARCHIVE_FORMAT`, `canShareFile`, `lastPerformance`), so
  each module's surface is what it actually offers.

### Fixed

- DEVELOPER_README claimed **224 tests**. There are 646.

## [1.2.16] — 2026-08-02

Storage schema **v7** — unchanged. Nothing stored changes; the figure is recomputed from the
sets you already have, so **Total lifted** goes up the moment you open this build.

### Fixed

- **Dumbbell work counts both dumbbells in your total lifted.** A press with two 30s is 60kg
  moved, but 30 is the number anyone writes down — so every dumbbell session was being counted
  at half, and the more dumbbell work you did the further out the figure drifted.
- **The record page now says when a weight is per hand**, so there is no question which number
  to type. The exercise description carries a matching **Weight per hand** tag.

The rule, in full, is in [`src/catalog/perSide.ts`](src/catalog/perSide.ts):

- **Dumbbells count double by default** — a dumbbell exercise means one in each hand unless the
  name says otherwise. **Kettlebells only when the name says two of them** (Double, Two-Arm,
  Alternating), because one bell is the norm.
- **One-arm work counts once.** Only one side is loaded at a time, so the weight written down
  *is* the whole load. Train both arms and log it as a single set and you are undercounted by
  half — log it as two sets, one per side, which is what the set list is for.
- **Anything held in both hands counts once**: goblet squats, pullovers, two-handed swings. A
  hand-checked list of eleven exercises the naming would otherwise get wrong is in that file
  with a reason against each.
- **Two-stack cable machines are not covered.** On a crossover each side really does carry the
  selected weight, but the dataset has no field that marks them and the naming gives no reliable
  signal, so guessing would be worse than the known gap.

## [1.2.15] — 2026-08-02

Storage schema **v7** — unchanged.

### Fixed

- **The box you are typing into stays on screen when the keyboard opens.** Tapping a weight or
  reps field in a live workout used to push the row you were editing under the keyboard, or off
  the screen entirely — the editing worked, you just could not see it.
  - The field is now **scrolled to the middle of what is still visible**, both when it is
    tapped and again once the keyboard has finished opening, which is the first moment the
    room left is actually known. This applies to every field in the app, not only the set rows.
  - **A live workout gives up its furniture while you type**: the Finish and Discard buttons
    and the muscle chips step aside, and come straight back when the keyboard closes. With a
    keyboard covering two thirds of a phone, a pinned footer was taking a share of the rest
    that the row being edited needed more.

## [1.2.14] — 2026-08-02

Storage schema **v7** — unchanged.

### Added

- **Tap an exercise photo to open it full screen.** Pinch to zoom, drag to move around, double
  tap to jump in and back out, and a close button top right. Where the elbow is, or how far the
  bar travels, is not legible in a thumbnail.
  - **Zoom buttons as well as the pinch.** Pinching needs two free hands, and this gets read
    mid-set with one — and it is the only way in at all with a mouse.
  - **Step between the start and finish frames without closing**, since the pair only means
    something read together. Moving to the other frame returns it to fitted.
  - A fitted photo cannot be dragged off the screen, and zooming out always pulls the image back
    inside the frame rather than leaving it stranded against one edge.

## [1.2.13] — 2026-08-02

Storage schema **v7** — unchanged.

### Changed

- **The muscle chips in a live workout read `2/6` instead of `2`** — sets recorded out of what
  the whole session holds for that muscle, so you can see how much of today's shoulders is left
  without counting rows.
  - The chips appear **from the moment the workout starts**, saying what it is going to be
    (`Chest 0/9`) rather than staying blank until something is recorded.
  - Ranked by the planned total, so the row does not reshuffle as the numbers fill in.
  - A chip lights up once that muscle has had everything the workout holds for it.
  - Halves are shown, not rounded away: a muscle assisting a movement earns half a set, and
    `Triceps 0.5/1.5` is the honest reading.

## [1.2.12] — 2026-08-02

Storage schema **v7** — unchanged.

### Changed

- **A live workout sorts itself as you go**: exercises you have finished collect at the top,
  the one under way sits below them, and everything still to do stays together at the bottom
  instead of being broken up by the ones already ticked off.
  - Within each of the three groups the plan's own order survives, so nothing shuffles for no
    reason.
  - Un-record every set of an exercise and it goes back where the plan had it.
  - This is display order only. Nothing about the workout is rewritten, and History still shows
    a finished workout in the order it was done.

## [1.2.11] — 2026-08-02

Storage schema **v7** — unchanged.

### Added

- **A workout opens on the numbers you lifted last time.** Start a plan and every exercise you
  have trained before is pre-filled with that session's weights and reps, set by set, so last
  time is in front of you while you decide today's. Exercises you have never done fall back to
  the plan's own template.
  - **Set by set, in the order you did them** — a back-off set stays a back-off set. Plan a
    fourth set where you did three and it repeats the last one.
  - **Nothing is recorded by this.** They are targets, editable as always, and a set only counts
    once you tick it.
  - Only sets you actually recorded count as "last time"; numbers typed into a workout you never
    ticked off are ignored.
  - "Last time" follows the day you trained, not the order workouts were created — so moving a
    workout to its real date in History changes what the next one opens on.
  - Adding an exercise mid-workout does the same. Adding one while correcting a past workout
    looks at what came before *that* day, not at this week.

## [1.2.10] — 2026-08-02

Storage schema **v7** — unchanged.

### Changed

- **Correcting a set now corrects the ones after it.** Find the bar loaded at 60 instead of the
  50 you planned, fix the first set, and the remaining sets follow. It used to take one edit per
  set.
  - **Recorded sets are never rewritten.** A recorded set is what you actually lifted; an
    unrecorded one is only a target, and targets are what this updates.
  - Only the field you changed travels. Fixing a weight leaves a rep target alone.
  - Sets *above* the one you edited are left alone — they have already happened.
  - Correcting a past workout in History is unaffected: every set in a finished workout is
    recorded, so the edit changes exactly the set you are looking at.

## [1.2.9] — 2026-08-02

Storage schema **v7** — unchanged.

### Added

- **The rest timer length is yours to set**, in **Profile → Rest timer**. One tap for 45s, 1:00,
  1:30, 2:00 or 3:00, or type any value up to ten minutes. Zero turns the timer off.
  - **Plans you have already built are retimed to match.** Rest is stored per exercise, but
    nothing has ever been able to set it per exercise — every stored value is a copy of whatever
    the default was when that exercise was added. Leaving them behind would have made the new
    setting look like a switch that does nothing.
  - A workout already in progress is retimed too, since that is usually where you notice you
    want longer. A **finished** workout is a record of what happened and is never touched.

## [1.2.8] — 2026-08-02

Storage schema **v7** — unchanged.

### Changed

- **A fresh install starts in pounds.** The unit used to be kilograms, overwritten once on first
  launch by whatever the phone's region reported — so it depended on a setting most people have
  never opened, and a phone reporting metric handed a pounds lifter kilograms. Now it is simply
  pounds, changed in two taps in **Profile → Units** if you want kilograms.
  - **An update never touches a unit you have already got.** The default only ever decides a
    first launch; stored settings are laid over it. There is a migration test for exactly this:
    an install on kilograms upgrades still on kilograms.
  - Weights are still stored in kilograms underneath, so switching the display never rewrites
    a single logged set.

### Removed

- The device-region unit seeding, along with `preferredUnit()` and the `unitSeededFromDevice`
  flag it needed. A fixed default needs neither.

## [1.2.7] — 2026-08-02

Storage schema **v7** — unchanged. Documentation only; the app itself is identical to 1.2.6.

### Changed

- **Committing and pushing are now separate decisions.** Each finished feature gets its own
  commit and patch tag right away, but a push — which triggers a metered Netlify build — waits
  for a minor or major bump and carries the accumulated patch commits out with it. Written up in
  [AGENTS.md](AGENTS.md) and
  [docs/RELEASING.md](docs/RELEASING.md#committing-is-local-pushing-is-a-release).

## [1.2.6] — 2026-08-02

Storage schema **v7** — unchanged, so this is an ordinary upgrade.

### Added

- **Any past workout can be corrected.** Open it from History and tap **Edit**. Weights, reps,
  times and distances become editable; sets can be added or deleted; exercises can be added or
  removed; and the workout itself can be renamed, moved to another date and time, and given the
  length it actually took.
  - **Moving a workout moves everything in it.** The end time and every set's timestamp shift by
    the same amount, so the workout keeps its length and the order its sets were recorded in.
    This is not cosmetic: the body map, the weekly volume and each exercise's history all read
    the set timestamps, so a workout moved without them would go on counting on the old day.
  - **A set added to a finished workout is recorded straight away**, stamped with the time of the
    set it was copied from rather than today's — there is no workout left to record it during,
    and an unrecorded set inside history would show on screen while counting for nothing.
  - **An exercise added to a finished workout arrives with one set**, not the usual three. A
    finished workout is a record of what happened, so inventing sets is the wrong default.
  - History stays **read-only until you ask to edit it**, and the delete buttons only exist in
    edit mode. A mistap while browsing should not be able to rewrite a record.
  - Finishing an edit drops any exercise left with no sets, and offers to delete a workout
    emptied of everything.
  - The correction reaches your backup with no extra step: the folder already holds the sessions,
    and auto-export watches them. A workout retimed across New Year moves between year shards
    cleanly — the new year is rewritten and the old file removed, never left holding a duplicate.

### Fixed

- A date field no longer commits a half-typed value. Month and day now require two digits, so
  typing `2026-07-30` no longer flickers the workout onto the 3rd of the month on the way past
  `2026-07-3`.

## [1.2.5] — 2026-08-02

Storage schema **v7**.

### Changed

- **A plan is a day of the week.** No more free-text names: each plan is Monday through Sunday,
  chosen from a picker, at most one per day. That was already the truth — the week review reads
  plans as days and checks that muscles are trained on two *different* ones — but it was left
  implicit, and a name let the two drift apart. Moving a plan onto a day that is taken swaps the
  two, because rearranging a week should be one tap.
  - Existing plans are dealt onto weekdays in creation order, and one already named after a day
    keeps that day. **The names people typed are kept** rather than discarded.
- **Export writes a folder, not a file**, where the browser allows it. The first Export asks
  where to put it, creates `GRam/` there, and every export after writes into the same folder.

### Added

- **A sharded archive format.** `manifest.json` indexes everything with checksums; plans and
  profile are one file each; workouts are split **one file per calendar year**. Only the current
  year is ever rewritten, so the cost of saving stays flat however long the history gets —
  tested at 100 years and 15,000 sessions, where logging one more set rewrites two files.
  Reading is deliberately forgiving: a missing manifest, a missing year, a failed checksum or a
  truncated shard are warnings, and everything else still comes back.

### Removed

- **"Paste"**, and the JSON dump shown after every export.

## [1.2.4] — 2026-08-02

### Changed

- **Export goes back to where it went last time.** On a browser that can hold a file permission
  (Chrome, Edge) the first Export asks where to save and every one after writes straight there,
  no dialog. Elsewhere — including every iPhone — it hands the file to the share sheet, but the
  filename is now fixed, so saving into the same folder replaces the previous copy.
- **The backup filename is stable: `gram-backup.json`.** It used to carry the date, which meant
  every export created a *new* file and a folder slowly filled with near-identical copies, none
  of them obviously current. The date is still recorded inside the file.

## [1.2.3] — 2026-08-02

### Changed

- **"Export a backup" is now just "Export".**
- **Removed "Paste".** It existed as a fallback for platforms that could not open a file picker,
  and there are none — the picker works in an iOS home-screen web app too, which is the case it
  was there for. Import covers it.

## [1.2.2] — 2026-08-02

Storage schema **v6** — adds a version log; nothing existing changes.

### Added

- **About**, at the bottom of Profile: app version, data-format version, catalogue size, and
  **a log of every build this device has run**, with the date each first appeared. There is no
  server and no crash reporting, so "which version am I actually on?" had no answer — a question
  that went several rounds during the app-icon problem. The log is per device and an imported
  backup does not change it.

### Changed

- **The Plans tab is now "My week".** Its plans were never a library to pick from; they are the
  days of one training week, read together and checked for balance at the bottom of the screen.
  The name now says so, and the empty state and the add field talk about training days.
- **Removed the "This device" card.** Model, manufacturer, language, region and time zone were
  read from the phone and then never used for anything — a list of facts you already knew about
  your own phone. The one line worth quoting when something is wrong, the system string, moved
  into About.
- **Removed the "Health app sync" card.** It said the feature would arrive with the first
  development build, which is not true under this project's constraints, and a promise the app
  cannot keep is worse than silence. [docs/ROADMAP.md](docs/ROADMAP.md) now explains why: there
  is no web API for HealthKit or Health Connect, a native build is required, and on iOS the
  HealthKit entitlement needs a paid Apple Developer account — which zero-payment rules out.
  On Android it would be reachable.

## [1.2.1] — 2026-08-02

### Changed

- **Every commit now bumps the version and carries a tag.** Patch by default; minor and major
  only when asked for, resetting the levels below them. Written up in
  [AGENTS.md](AGENTS.md) and [docs/RELEASING.md](docs/RELEASING.md).
- **The exercise-recommendation review is tied to the minor series**, not to every version.
  `RECOMMENDED_REVIEWED_FOR` now holds `"1.2"` rather than `"1.2.0"`. With a patch bump on every
  commit, demanding a re-review each time would make the check noise, and noise gets stamped
  past without reading.
- **The muscle filter shows all its tags at once.** Eight groups — the same ones the week review
  checks — wrapped over two lines instead of seventeen muscles in a horizontal scroller that hid
  most of them. Tapping *Back* covers lats and mid back together. Calves, abs and the rest are
  still a word away in the search box.
- **Removed the goal, experience and equipment inputs from Profile.** All three were write-only:
  nothing in the app read them back, and the equipment card claimed the catalog was filtered by
  it, which was never true. The fields stay in stored data so the questions can return when
  something uses them.

### Fixed

- **The last character of a plan name still resisted deletion.** The previous fix addressed the
  store; the real cause was the input reading its value back out of the store on every keystroke,
  which on react-native-web races the browser and resets the field. The field now owns its own
  text — the same fix `NumberField` already carried, for the same reason.
- **A plan with no exercises could still not be started from the plan editor.** The Plans screen
  guard was removed in 1.2.0; the editor had a second copy of it.
- **The app did not fill the iPhone screen.** 1.2.0 pinned the layout to `visualViewport.height`
  at all times, which on iOS is not the full screen when the app paints under the status bar and
  home indicator. It now only does so while a keyboard is actually covering part of the screen.

## [1.2.0] — 2026-08-02

Backups that take themselves, where the browser allows it. Storage schema **v5** — adds a
backup record; plans and workouts are untouched.

### Added

- **Automatic export.** Choose a file once and GRam rewrites it a couple of seconds after
  anything changes. Put it in a synced folder and the backup leaves the device too.
  **Only where the browser permits it** — the File System Access API exists in Chrome and Edge
  on desktop and nowhere else. Not Safari, on any platform, and not Chrome on Android. The card
  says so plainly rather than offering a switch that quietly does nothing.
- **Backup reminders**, which is what iPhone gets instead. Measured in sets logged since the
  last backup, not in days: someone who has not trained in a fortnight has nothing at risk,
  someone who logged forty sets this week has a week to lose. It escalates rather than nagging
  from the start.
- The app now asks for **persistent storage** after an export, so a browser is less likely to
  reclaim space from a site it thinks is idle.

### Fixed

- **The last character of a plan name could not be deleted.** The store rejected an empty name
  and handed the old one back, so backspace put the letter straight back. Names can now be
  cleared and retyped; an abandoned blank one becomes "Untitled plan" when the field loses focus.
- **A plan with no exercises refused to start**, which was inconsistent with the "Start an empty
  workout" button directly below it, and wrong — building the session as you go is a normal way
  to train. The session screen can add exercises live.
- **Tapping the search box made the whole Exercises page scrollable.** The iOS keyboard shrinks
  the visual viewport but leaves the layout viewport at full height, so the header, filter chips
  and tab bar all became draggable. The layout is now pinned to the visual viewport and only the
  results list scrolls.

## [1.1.0] — 2026-08-02

Your data can leave the device now. Storage schema **v4**, unchanged.

### Added

- **Backup and transfer**, on the Profile tab. Export writes one file holding every plan,
  workout, setting and profile field; Import reads it back. This closes the trap the app has
  had since the start: everything lived on one device, and on iOS removing a home-screen web
  app takes its storage with it — which is also the only way to change its icon. A cosmetic
  change used to cost a training history.
- **Import accepts more than its own exports** — a raw zustand blob copied out of browser
  storage, or a bare state object, both work. That is a real recovery route when the app will
  not open. Backups written at an older schema are migrated on the way in.
- **Import always confirms first**, showing what is in the file against what is on the device,
  and saying plainly that it replaces rather than merges.
- Export degrades rather than failing: the system share sheet where it exists (the only route
  that works in an iOS home-screen web app), then a file download, then the clipboard — and the
  text is always on screen to select regardless.

### Fixed

- **Stored data was only validated when a migration ran.** zustand calls `migrate` on a version
  mismatch, so a blob already at the current schema went into live state unchecked, and a
  partial or truncated write could blank a screen. Found by seeding one into the running app.
  Validation now runs on every load, migration or not.

## [1.0.0] — 2026-08-01

**The app is now called GRam.** Storage schema **v4**, unchanged from 0.3.0 — the rebrand moves
no data.

### Changed

- **Renamed from FitRam to GRam**, with new artwork: app icon, and the landscape and portrait
  splash screens. Both splash images had the same bottom-right sparkle as the old ones and are
  cropped past it.
- **Four identifiers deliberately still say `fitram`** — the storage key, the bundle id, the
  `FitRam_` exercise-id prefix and the EAS slug. Every one of them is load-bearing: renaming
  them orphans user data, forks the app install, or breaks saved plans. They are invisible to
  users and documented in
  [docs/RELEASING.md](docs/RELEASING.md#names-that-kept-fitram-through-the-rebrand) so a later
  tidy-up does not "finish the job" and lose everyone's training history.
- **The week review demands a second training day first.** "Twice, on different days" cannot be
  met by a one-day week whatever exercises are in it, so with fewer than two plans the review
  now shows a single blocking item — add another day — instead of eight unfixable muscle gaps.
  It has no Ignore button, because it is a precondition rather than an opinion.
- **Fix lets you choose the exercise.** It opens the full exercise list filtered to the muscle
  in question, recommended picks starred at the top, searchable for anything else — then asks
  which day. It warns if the exercise you picked will not actually close the gap.
- **The plan editor no longer asks what a set records, or for a rest time.** The catalog already
  knows a plank is timed and a bench press is weight × reps, and rest comes from Settings. Two
  chip rows per exercise asking the user to restate facts the app has.

## [0.3.0] — 2026-08-01

Plans read as a week. Storage schema **v4** — adds one list; nothing existing changes.

### Added

- **Week review** on the Plans tab. Your plans are read together as a week and checked against
  one rule: eight muscle groups — chest, shoulders, triceps, back, biceps, glutes, hamstrings,
  quads — each trained at least twice a week, on different days, as the **primary** muscle of an
  exercise. Assistance work does not count. Reasoning in
  [docs/STUDY.md §4](docs/STUDY.md#4-defining-a-balanced-week).
- **Fix** on every issue: one tap adds the recommended exercise for that group to a day you
  choose. Only days that do not already train it are offered.
- **Ignore** on every issue, so advice you disagree with goes away and stays away, and
  **Review again** to bring all of it back.

### Fixed

- **Nested controls in exercise rows.** The picture and the row were one press target inside
  another, which react-native-web renders as a `<button>` inside a `<button>` — invalid HTML, a
  hydration error on every row, and two overlapping controls with no boundary for anyone using
  a screen reader. They are siblings now, in the exercise list and in the plan/session cards.
  Outside a description sheet the picture renders as a picture rather than a disabled button,
  so it no longer takes a dead place in the tab order.

### Changed

- The add-plan box is a single compact row and sits **after** the plan list rather than above
  it — the same shape as adding an exercise inside a plan.
- The exercise search keeps **one** filter: primary muscle. Tapping Chest now gives the 84
  exercises that target the chest rather than the 151 that involve it. The equipment, category
  and difficulty rows behind the filter toggle are gone; all three are searchable as text
  ("dumbbell chest", "beginner squat", "cardio"), so nothing became unreachable.
- The README banner uses the generated `assets/logo.jpg` instead of a separate hero image.
- Documentation no longer describes the app by reference to any commercial product. `docs/STUDY.md`
  is now an account of the training model itself, sourced from published exercise science.

## [0.2.0] — 2026-08-01

Search that finds things. Storage schema **v3**, unchanged — nothing to migrate.

### Added

- **Forgiving search.** A term is matched against the exercise name, the muscles it trains, the
  equipment and the category, through rungs that get progressively looser: exact word, prefix,
  singular/plural, punctuation-free run, gym shorthand, then a bounded typo. "pushup" finds
  Push-Up, "db curl" finds Dumbbell Curl, "squt" finds squats, "rdl" finds the Romanian
  deadlift.
- **Search by muscle.** Typing "chest", "pecs", "abs", "quads" or "legs" returns everything that
  trains it, not only the handful with the word in the name.
- **Recommended-first ordering.** A search that names a muscle comes back in three bands: the
  two exercises the evidence recommends for that muscle, then everything you have actually
  recorded — most-recorded first — then the rest by relevance. The picks carry a **TOP PICK**
  badge. An ordinary name search is left alone. Basis and sources in
  [docs/STUDY.md §6](docs/STUDY.md#6-which-exercise-should-the-app-put-first).
- **Six movements the dataset was missing** — incline treadmill walk, hiking, rucking, swimming,
  fan bike and battle ropes. free-exercise-db carries only fourteen cardio entries, and none of
  them was an incline walk.

### Changed

- The recommendations must be re-reviewed on every version bump; a test fails until the stamp in
  `src/catalog/recommended.ts` matches `package.json`. See
  [docs/RELEASING.md](docs/RELEASING.md#re-reviewing-the-exercise-recommendations).

### Performance

- Search costs ~1.3 ms per keystroke, ~2.9 ms through the typo path. Typo correction only runs
  when the query matched nothing read literally, and a 26-bit letter-set comparison rejects
  candidates before any edit-distance matrix is allocated.

## [0.1.0] — 2026-08-01

First proof of concept. Storage schema **v2**.

### Added

- **Exercise catalog** — 873 movements from free-exercise-db, searchable by name and filterable
  by muscle, equipment, category and difficulty.
- **How-to pages** — demonstration photos, numbered instructions, primary and secondary muscles,
  and your own logged history of that movement.
- **Custom plans** — reusable exercise lists; add, remove and reorder exercises, and set the
  default sets, weight, reps and rest for each.
- **Live workouts** — start from a plan or empty; add and remove sets, edit weight, reps, time or
  distance inline, record a set and un-record it, with a rest timer that starts on each recorded
  set. Finishing keeps only recorded sets.
- **Body heatmap** — front and back figures coloured by trailing 7-day volume or by current
  recovery, with a per-muscle breakdown.
- **History** — 7-day rollup plus a detail page per finished workout.
- **Profile** — body details, training goal, experience and available equipment. Weight units
  default from the phone's region; device model, OS, language and time zone are shown.
- **Data safety** — versioned schema with a forward migration chain, a verbatim pre-migration
  backup, and shape validation on load.

### Notes

- Training load is measured in *effective sets* — 1.0 per targeting muscle, 0.5 per assisting
  muscle — rather than tonnage, so timed and weighted exercises are comparable.
- Exercise photographs load from the upstream repository at runtime and are **not** cleared for
  redistribution. See [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md) before publishing.
- Apple Health / Health Connect import is not implemented; it needs native modules that cannot
  run in Expo Go.

[0.1.0]: https://github.com/
