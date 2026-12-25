# Sparzi Mobile 2.0 — Ground-Up Rebuild Architecture

Project **RPL-001** rebuilt cleanly from scratch using parallel background engineering agents.

## Key Upgrades Over v1

- **Reducer-Based State Architecture** (`src/state/SparziStore.tsx`) replacing ad-hoc hook closures with predictable, typed actions
- **Dynamic High-Contrast Theme Engine** (`src/design/tokens.ts`) supporting live WCAG-minded contrast switching across every screen
- **Richer Social Features (100% Fictional Local Demo)**:
  - **Sparks Stories Rail** with interactive viewer modal & seen tracking
  - **Interactive Polls** inside posts and inside the Create Post composer
  - **Re-Sparks, Tags, Search, and Pinned Sparks**
  - **Sparzi Circles** with Rules, Channels, Discover/Joined filters, and detail view
  - **Watch** with simulated playback progress, duration formatter, CC captions, audio-mute default, and creator follow toggles
  - **Messages** with emoji reactions, simulated typing indicator/reply, and DM privacy shield
  - **Notifications** grouped by *Today* / *Earlier* with category filters & deep links
  - **Settings & Privacy** with Youth Safety Mode, Screen-Time Reminder, High-Contrast Boost, Reduced Motion, Blocked/Muted managers, Safety Reports log, and Demo JSON Export
- **Supabase-Ready Repository Contract** (`src/services/api.ts`) cleanly isolating local simulation from future `@supabase/supabase-js` implementation
