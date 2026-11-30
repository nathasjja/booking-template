# Kriya Booking

A white-label booking app for health spas. Guests can find a treatment by mood, book it in three steps, collect rewards and come back regularly. It runs in the browser on phone and desktop, and installs to the home screen as a PWA.

This is version 2: a rebuild in Vite + React of the original vanilla-JS app ([jdalcinAI/kriya-booking](https://github.com/jdalcinAI/kriya-booking)). It has the same features, a new design system and a cleaner structure, ready for a real backend.

## Run it

```bash
npm install
npm run dev       # local development
npm run build     # production build in dist/
npm run preview   # serve the build locally
```

`dist/` is a static site. Deploy it to Netlify, GitHub Pages or any static host. The app uses hash routing (`#/book/...`), so it needs no server rewrites.

Data is stored in the browser (`localStorage`). Use **Me → Reset demo data** to start again as a new guest.

## Features

| For guests | Why it matters to the spa |
|---|---|
| Mood-based discovery ("How do you want to feel?") | Guests find treatments by feeling instead of jargon |
| 3-step booking (Time → Enhance → Details) with live availability and specialist choice. No card needed | Fewer drop-offs |
| Last-minute openings at 20% off | Fills empty slots |
| Add-ons with "Pairs well" suggestions | Higher spend per booking |
| First-visit welcome offer (20%) | Converts first-time visitors |
| Rewards: points, tiers (Seed → Bloom → Radiance), redeem for credit | Reasons to come back |
| Rebook prompts ("same time in 4 weeks, save 10%") | Regular visits |
| Referrals (give $25, get 250 points) | New clients through existing ones |
| Circle membership | Recurring monthly revenue |
| Gift cards with live preview | Revenue up front |
| Ratings (+50 points), add to calendar (.ics), reschedule, cancel with policy | Fewer no-shows, more reviews |

**For the spa: Studio** (`#/studio`) shows today's revenue, appointments, occupancy, a 7-day occupancy chart, today's schedule and suggestions.

## Design system

The UI follows the **Kriya Booking** design system. It combines the Halo principles from KRIYĀ Systems (colour as a signal, three type voices, honest copy) with the UI UX Pro Max spa/wellness profile (soft depth, calm palette, gentle motion, accessibility first).

- Tokens: `src/theme/theme.css`
- Components and layout: `src/styles/global.css`
- Light theme only. Every text pair passes WCAG AA, touch targets are 44px or more, keyboard focus is always visible, and reduced motion is respected.

## Make it yours (white-label)

1. **Spa details and catalogue:** `src/data/spa.js` holds the name, address, hours, services, prices, specialists, add-ons, memberships, tiers and reviews.
2. **Colours and fonts:** `src/theme/theme.css`. Keep the token names. Recheck contrast after changing colours.
3. **Logo:** `src/theme/Logo.jsx`, plus `public/icon.svg` and `public/icon-maskable.svg`.

## Project structure

```
src/
  main.jsx               Router and app shell
  theme/                 Tokens and logo (the white-label layer)
  styles/global.css      Components and layout
  data/spa.js            Spa catalogue and configuration
  lib/
    availability.js      Slots, openings, simulated other bookings
    pricing.js           Quotes, offers, tiers, points
    format.js            Money, dates and times
    device.js            Calendar file, clipboard, haptics
  store/
    repository.js        Persistence seam (localStorage today)
    store.js             State and actions
  components/            Layout, cards, sheet, toasts
  pages/                 One file per screen
public/                  Icons, manifest, service worker
```

## Going to production

1. **Backend:** replace `load()` and `save()` in `src/store/repository.js` with Supabase (or another API). Replace `synthBusy()` in `src/lib/availability.js` with real bookings.
2. **Accounts:** sign-in by email or SMS code, so bookings and points follow the guest across devices.
3. **Payments:** deposits, gift cards and memberships through Stripe or Xendit.
4. **Notifications:** confirmations, reminders, rebook nudges and waitlist alerts by email or WhatsApp.
5. **Admin:** let staff edit services, schedules and offers instead of editing `spa.js`.
