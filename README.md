<div align="center">

<img src="assets/logo.jpg" alt="GRam — personal workouts & weightlifting" width="720">

# GRam

**Plan your sets. See which muscles you've actually trained.**

### [▶ Open GRam](https://grambygram.netlify.app)

Free · No account · Works offline · Your data never leaves your phone

</div>

---

## Install it on your phone

It installs to your home screen like a normal app — own icon, fullscreen, works with no signal.

### iPhone

1. Open **[the app link](https://grambygram.netlify.app)** in **Safari**
   *(must be Safari — Chrome on iOS can't install apps)*
2. Tap the **Share** button — the square with an arrow, in the bottom bar
3. Scroll down and tap **Add to Home Screen**
4. Tap **Add**

### Android

1. Open **[the app link](https://grambygram.netlify.app)** in **Chrome**
2. Tap the **⋮** menu
3. Tap **Install app** (or **Add to Home screen**)

Then open it from the new icon. If there's no address bar at the top, it installed properly.

> **Open it once while you have signal.** That first launch downloads and stores the whole app on
> your phone. After that it works anywhere — including a basement gym with no reception.

---

## What it does

### 📋 Plan your week

A plan is a **day of the week** — Monday push, Wednesday pull, and so on. Fill each day from
**897 exercises**, searchable by name, equipment or muscle and filtered by primary muscle. The
week review then checks the shape of it: every major muscle group twice a week on two different
days, with one tap to fix whatever is missing.

### 🏋️ Run your workout

Start a plan and it becomes a live session. Each exercise is one tappable row — open it, and:

- Record a set with one tap, or tap again to un-record it
- Change the weight, reps, time or distance as you go
- Add or delete sets on the fly
- The rest timer starts itself when you record a set

### 🔥 See what you've trained

The **Body** tab colours a front and back figure by what you've actually worked — either this
week's volume, or how recovered each muscle is right now. It's the fastest way to notice you've
skipped legs for two weeks.

### 📈 Look back, and fix what you got wrong

Every finished workout is kept, with a 7-day rollup and a full breakdown. Each exercise also
keeps its own history, so you can see what you lifted last time before deciding today's weight.

Any past workout can be corrected — **open it and tap Edit**. Change a weight you mistyped, add
the set you forgot to record, drop an exercise you did not really do, rename it, or move the whole
thing to the day it actually happened. Everything follows: the body map, the weekly volume and
your backup all move with it.

---

## Questions

**Does it cost anything?**
No. No subscription, no account, no ads.

**Where is my data?**
On your phone. There's no account, and your plans and workouts are never uploaded, so nobody,
including me, can see your training. The one exception is a Weird walking alert, which has to come
from a server to reach a phone in the background. The phone encrypts each alert to itself before
handing it over, so the server holds only the times and a push address, and deletes them when the
walk ends.

**Can I back it up, or move it to another phone?**
Yes. **Profile → Backup and transfer → Export** writes a `GRam` folder holding every plan,
workout and setting. Keep it in Files or iCloud; **Import** reads it back. That is also how you
move an install: export, remove the app, add it again, import.

On a desktop browser that supports it (Chrome or Edge), the export can stay switched on and keep
that folder up to date by itself as you train. Safari has no such capability, on any device, so
on an iPhone Export is a deliberate tap.

**Will I lose my workouts when it updates?**
No. Updates apply automatically the next time you open it, and your data carries across. This is
tested against real data from older versions.

**Do my two phones share data?**
No. Each phone keeps its own separate log, because nothing is synced through a server. Pick one
as your gym phone.

**Can I use it with no internet?**
Yes, once it's installed. That's the point.

**What actually deletes my data?**
Export a backup first and none of this matters. Otherwise: removing the app from your home
screen, clearing your browser storage, or tapping
**Erase all data** in the Profile tab.

---

## For developers

Setup, architecture, testing and deployment: **[DEVELOPER_README.md](DEVELOPER_README.md)**

GRam is [Apache 2.0](LICENSE) licensed. It is **never published to an app store** — see
[docs/DISTRIBUTION.md](docs/DISTRIBUTION.md). All exercise artwork is original; the exercise data
is public domain. Full accounting in [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).

An independent, personal project. Not affiliated with any commercial fitness app.
