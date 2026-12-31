#!/usr/bin/env node
// Generates daily-feed.json for Sparzi Live Demo (gh-pages).
// Zero external dependencies, zero API keys, zero external hotlinks.
// Usage: node scripts/generate-daily-feed.mjs [outputPath]

import fs from 'node:fs';
import path from 'node:path';

const outPath = process.argv[2] || 'daily-feed.json';
const now = new Date();
const overrideDate = process.env.SPARZI_DATE;
// Default to US Pacific calendar day so morning/midday/evening/night match the target demo schedule
const dateStr = overrideDate || new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Los_Angeles',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
}).format(now);

const [yy, mm, dd] = dateStr.split('-').map(Number);
const noonUtc = new Date(Date.UTC(yy, mm - 1, dd, 20, 0, 0));
const wd = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][noonUtc.getUTCDay()];
const niceDate = new Intl.DateTimeFormat('en-US', {
  timeZone: 'UTC',
  weekday: 'short',
  month: 'short',
  day: 'numeric',
}).format(noonUtc);

function fnv1a(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

const seed = fnv1a(dateStr);
const pick = (arr, shift = 0) => arr[(seed >> shift) % arr.length];

const MORNING_PHOTOS = [
  { authorId: 'user-hana', cid: 'c-grn', cname: 'Home & Garden', photoKey: 'farmers_market', cap: `${wd} Market Table · Daily Photo`, body: `Happy ${wd}! Swung by the neighborhood market early — grabbed fresh basil, tomatoes, and sunflowers to kick off the day.`, tags: ['morning', 'market', 'daily'] },
  { authorId: 'persona-priya', cid: 'c-cal', cname: 'Daily Creatives', photoKey: 'w2', cap: `${wd} Morning Coffee · Daily Photo`, body: `Starting ${wd} slow with a warm pour-over and my notebook before messages pile up. What’s your first win today?`, tags: ['coffee', 'morning', 'daily'] },
  { authorId: 'user-elena', cid: 'c-cos', cname: 'Golden Hour Photos', photoKey: 'elena_scenic', cap: `Crisp ${wd} Horizon · Daily Photo`, body: `Step outside for five minutes if you can this ${wd} morning — the light is super clear right now!`, tags: ['morning', 'outdoors', 'daily'] },
  { authorId: 'persona-maya', cid: 'c-bld', cname: 'Indie Builders', photoKey: 'maya_desk', cap: `${wd} Studio Start · Daily Photo`, body: `Fresh ${wd} checklist: tea steeping, inbox cleared, and two small polish fixes lined up.`, tags: ['morning', 'design', 'daily'] },
];

const MIDDAY_VIDEOS = [
  { authorId: 'persona-priya', cid: 'c-grn', cname: 'Home & Garden', title: `${wd} Farmers Market Walk`, body: `Quick midday video clip from the market aisle — heirloom tomatoes, sunflowers, and crisp breeze audio!`, tags: ['midday', 'market', 'video'], thumbKey: 'farmers_market', videoUrl: './videos/farmers_market.mp4', cat: 'Lifestyle', cap: '“Go early for the crispest herbs and best morning sunlight.”', tone: 'nature' },
  { authorId: 'user-tariq', cid: 'c-bld', cname: 'Indie Builders', title: `${wd} UI Contrast Check`, body: `Quick midday clip comparing Light & Dark mode readability — toggle theme in Settings to test both!`, tags: ['design', 'ui', 'video'], thumbKey: 'w3', videoUrl: './videos/ui_demo.mp4', cat: 'Tech', cap: '“Readable contrast keeps both modes effortless.”', tone: 'studio' },
  { authorId: 'user-hana', cid: 'c-grn', cname: 'Home & Garden', title: `Balcony Herb Check-In`, body: `Fresh midday trim on the basil and mint crates — turn sound up for the breeze and wind chimes.`, tags: ['garden', 'lifestyle', 'video'], thumbKey: 'w4', videoUrl: './videos/balcony_garden.mp4', cat: 'Lifestyle', cap: '“Pinch right above a leaf node so herbs grow back fuller.”', tone: 'nature' },
  { authorId: 'user-elena', cid: 'c-cos', cname: 'Golden Hour Photos', title: `${wd} Coastal Overlook Clip`, body: `Short ocean overlook walk-through with real wave audio — tap Play to listen in!`, tags: ['travel', 'coast', 'video'], thumbKey: 'w1', videoUrl: './videos/coastal_drive.mp4', cat: 'Photography', cap: '“Pause 3 seconds on each shot before hitting record.”', tone: 'sunset' },
];

const EVENING_PHOTOS = [
  { authorId: 'user-elena', cid: 'c-cos', cname: 'Golden Hour Photos', photoKey: 'sunset_rooftop', cap: `${wd} Rooftop Sunset · Daily Photo`, body: `Golden hour hit just right tonight — rooftop string lights came on right as the sky turned peach and blue.`, tags: ['sunset', 'evening', 'daily'] },
  { authorId: 'user-tariq', cid: 'c-bld', cname: 'Indie Builders', photoKey: 'tariq_setup', cap: `${wd} Evening Build Desk · Daily Photo`, body: `Wrapping up today’s ${wd} mobile checklist before dinner. Tiny improvements add up fast!`, tags: ['tech', 'evening', 'daily'] },
  { authorId: 'user-leo', cid: 'c-grn', cname: 'Home & Garden', photoKey: 'hana_garden', cap: `${wd} Golden Patio · Daily Photo`, body: `Watered the balcony crates right at dusk — rosemary and thyme are thriving this week.`, tags: ['garden', 'evening', 'daily'] },
  { authorId: 'user-kai', cid: 'c-cal', cname: 'Daily Creatives', photoKey: 'rainy_desk', cap: `${wd} Cozy Desk Glow · Daily Photo`, body: `Warm desk lamp on, notebook open, and rain outside. Calmest hour of the day.`, tags: ['desk', 'evening', 'cozy'] },
];

const NIGHT_VIDEOS = [
  { authorId: 'user-kai', cid: 'c-snd', cname: 'Beat Makers & Music', title: `${wd} Rainy Desk Study Loop`, body: `Late-evening calm clip with window rain, soft piano chords, and warm desk lamp glow — unmute for full ambience.`, tags: ['night', 'rain', 'music', 'video'], thumbKey: 'rainy_desk', videoUrl: './videos/rainy_desk.mp4', cat: 'Music', cap: '“Pair light window rain with sparse chords to wind down.”', tone: 'music' },
  { authorId: 'user-kai', cid: 'c-snd', cname: 'Beat Makers & Music', title: `${wd} Night Synth Equalizer`, body: `Built a fresh 90 BPM beat loop to close out ${wd} — watch the bars bounce and turn sound up!`, tags: ['beats', 'synth', 'video'], thumbKey: 'kai_synth', videoUrl: './videos/synth_loop.mp4', cat: 'Music', cap: '“Keep the drums warm and let the chords breathe.”', tone: 'music' },
  { authorId: 'user-elena', cid: 'c-cos', cname: 'Golden Hour Photos', title: `${wd} Twilight Rooftop View`, body: `One last 8-second look over the twinkling skyline tonight — ambient sunset pad audio on.`, tags: ['skyline', 'night', 'video'], thumbKey: 'sunset_rooftop', videoUrl: './videos/sunset_skyline.mp4', cat: 'Photography', cap: '“Ten minutes past sunset is peak skyline glow.”', tone: 'sunset' },
  { authorId: 'persona-priya', cid: 'c-cal', cname: 'Daily Creatives', title: `${wd} Calm Pour-Over Replay`, body: `Winding down ${wd} with warm Rhodes chords and rising coffee steam — zero rush.`, tags: ['coffee', 'calm', 'video'], thumbKey: 'w2', videoUrl: './videos/morning_coffee.mp4', cat: 'Lifestyle', cap: '“Slow evenings reset everything for tomorrow.”', tone: 'cafe' },
];

const DAILY_POLLS = [
  { authorId: 'persona-devon', cid: 'c-bld', cname: 'Indie Builders', body: `Quick ${wd} community check-in — what kind of bot videos do you want to see more of next week?`, q: 'More of which clips?', opts: [{ id: 'a', l: 'Music & lo-fi beats', v: 26 }, { id: 'b', l: 'Nature & travel walks', v: 34 }, { id: 'c', l: 'Quick tech & UI tips', v: 19 }] },
  { authorId: 'user-samira', cid: 'c-cal', cname: 'Daily Creatives', body: `Mid-day vibe check for ${wd} — how are you resetting between tasks today?`, q: 'Best quick break?', opts: [{ id: 'a', l: '5-minute walk outside', v: 38 }, { id: 'b', l: 'Fresh coffee or tea', v: 29 }, { id: 'c', l: 'Favorite calm song', v: 22 }] },
  { authorId: 'user-nora', cid: 'c-bld', cname: 'Indie Builders', body: `Checking in this ${wd} — are you browsing Sparzi in Dark Mode or Light Mode today?`, q: 'Today’s theme pick?', opts: [{ id: 'a', l: 'Dark Mode', v: 41 }, { id: 'b', l: 'Light Mode', v: 21 }, { id: 'c', l: 'Switch day/night', v: 27 }] },
  { authorId: 'user-leo', cid: 'c-grn', cname: 'Home & Garden', body: `${wd} neighborhood poll — if you had a free sunny afternoon, where are you heading first?`, q: 'Ideal afternoon spot?', opts: [{ id: 'a', l: 'Farmers market & coffee', v: 33 }, { id: 'b', l: 'Coastal overlook trail', v: 36 }, { id: 'c', l: 'Cozy rainy desk studio', v: 24 }] },
];

const mp = pick(MORNING_PHOTOS, 0);
const mv = pick(MIDDAY_VIDEOS, 2);
const ep = pick(EVENING_PHOTOS, 3);
const nv = pick(NIGHT_VIDEOS, 4);
const dp = pick(DAILY_POLLS, 5);

const payload = {
  schemaVersion: '1.0',
  date: dateStr,
  generatedAt: now.toISOString(),
  edition: `Daily Bot Edition · ${niceDate}`,
  slots: [
    {
      id: `daily-${dateStr}-morning`,
      slot: 'morning',
      slotLabel: 'Morning',
      hour: 6,
      kind: 'photo',
      authorId: mp.authorId,
      cid: mp.cid,
      cname: mp.cname,
      body: mp.body,
      tags: mp.tags,
      photoKey: mp.photoKey,
      photoCaption: mp.cap,
      tone: 'nature',
      likes: 36 + (seed % 29),
      resparks: 6 + (seed % 9),
    },
    {
      id: `daily-${dateStr}-poll`,
      slot: 'poll',
      slotLabel: 'Daily Poll',
      hour: 10,
      kind: 'poll',
      authorId: dp.authorId,
      cid: dp.cid,
      cname: dp.cname,
      body: dp.body,
      tags: ['poll', 'community', 'daily'],
      poll: { q: dp.q, opts: dp.opts },
      likes: 28 + (seed % 24),
      resparks: 5 + (seed % 8),
    },
    {
      id: `daily-${dateStr}-midday`,
      slot: 'midday',
      slotLabel: 'Midday',
      hour: 12,
      kind: 'video',
      authorId: mv.authorId,
      cid: mv.cid,
      cname: mv.cname,
      title: mv.title,
      body: mv.body,
      tags: mv.tags,
      thumbKey: mv.thumbKey,
      videoUrl: mv.videoUrl,
      dur: 8,
      durLabel: '0:08',
      cat: mv.cat,
      cap: mv.cap,
      tone: mv.tone,
      likes: 48 + (seed % 34),
      resparks: 9 + (seed % 11),
    },
    {
      id: `daily-${dateStr}-evening`,
      slot: 'evening',
      slotLabel: 'Evening',
      hour: 17,
      kind: 'photo',
      authorId: ep.authorId,
      cid: ep.cid,
      cname: ep.cname,
      body: ep.body,
      tags: ep.tags,
      photoKey: ep.photoKey,
      photoCaption: ep.cap,
      tone: 'sunset',
      likes: 52 + (seed % 31),
      resparks: 10 + (seed % 10),
    },
    {
      id: `daily-${dateStr}-night`,
      slot: 'night',
      slotLabel: 'Night',
      hour: 21,
      kind: 'video',
      authorId: nv.authorId,
      cid: nv.cid,
      cname: nv.cname,
      title: nv.title,
      body: nv.body,
      tags: nv.tags,
      thumbKey: nv.thumbKey,
      videoUrl: nv.videoUrl,
      dur: 8,
      durLabel: '0:08',
      cat: nv.cat,
      cap: nv.cap,
      tone: nv.tone,
      likes: 58 + (seed % 27),
      resparks: 11 + (seed % 12),
    },
  ],
};

const DAILY_FUN_REEL_POOL = [
  { key: '01', thumbKey: 'daily_fun_01', videoUrl: './videos/daily_fun_reel_01.mp4', cat: 'Travel', tone: 'sunset', tags: ['beach','friends','fun','reels'], titles: ['Golden Hour Beach Run', 'Shoreline Laughs With the Crew', 'Sunset Surf & Splash Day'], caps: ['Nothing beats running straight into golden-hour waves with your favorite people!', 'Salt air, bright sun, and nonstop laughs down the shoreline.', 'Board in hand and sunset light on full blast — best way to close the day.'] },
  { key: '02', thumbKey: 'daily_fun_02', videoUrl: './videos/daily_fun_reel_02.mp4', cat: 'Lifestyle', tone: 'sunset', tags: ['skating','sunset','friends','reels'], titles: ['Sunset Roller Skate Crew', 'Boardwalk Glide at Golden Hour', 'Palm Tree Skate Hangout'], caps: ['Holding hands and rolling straight into a pastel sunset under the palms!', 'Good balance, louder laughs, and zero rush down the boardwalk.', 'Retro wheels + warm breeze = instant weekend energy.'] },
  { key: '03', thumbKey: 'daily_fun_03', videoUrl: './videos/daily_fun_reel_03.mp4', cat: 'Music', tone: 'studio', tags: ['music','rooftop','friends','reels'], titles: ['Rooftop Guitar Sing-Along', 'String Lights & Good Songs', 'City Skyline Jam Night'], caps: ['Five friends, one acoustic guitar, and string lights over the twilight skyline!', 'When everyone knows the chorus and starts clapping along.', 'Coziest rooftop jam session of the week — calm piano remix on!'] },
  { key: '04', thumbKey: 'daily_fun_04', videoUrl: './videos/daily_fun_reel_04.mp4', cat: 'Lifestyle', tone: 'nature', tags: ['snow','winter','friends','reels'], titles: ['Sunny Snow Tubing Laughs', 'Bluebird Sled Hill Fun', 'Powder Day Group Hangout'], caps: ['Snow flying in every direction and nobody could stop laughing on the hill!', 'Cold air, bright sunshine, and the best crew for sled races.', 'Colorful puffers and nonstop smiles on a crisp mountain afternoon.'] },
  { key: '05', thumbKey: 'daily_fun_05', videoUrl: './videos/daily_fun_reel_05.mp4', cat: 'Lifestyle', tone: 'cafe', tags: ['icecream','sunny','friends','reels'], titles: ['Waffle Cone Street Walk', 'Triple Scoop Cheers', 'Sunny Afternoon Treat Run'], caps: ['Cheers to pistachio, berry, and mango scoops on a sunny afternoon stroll!', 'Best part of the walk? Debating whose waffle cone wins.', 'Pastel storefronts and instant smile energy with best friends.'] },
  { key: '06', thumbKey: 'daily_fun_06', videoUrl: './videos/daily_fun_reel_06.mp4', cat: 'Lifestyle', tone: 'nature', tags: ['tacos','food','backyard','reels'], titles: ['Backyard Taco Night Crew', 'Fresh Lime & Patio Laughs', 'Picnic Table Feast With Friends'], caps: ['Homemade tacos, sparkling lemonade, and the best stories around the picnic table!', 'Pass the salsa and add extra lime — patio hangouts hit different.', 'Simple food + great friends under backyard string lights.'] },
  { key: '07', thumbKey: 'daily_fun_07', videoUrl: './videos/daily_fun_reel_07.mp4', cat: 'Lifestyle', tone: 'studio', tags: ['arcade','bowling','fun','reels'], titles: ['Strike Celebration High-Five', 'Retro Arcade & Bowling Night', 'Neon Lanes Victory Moment'], caps: ['That instant triple high-five when the final pin finally drops!', 'Glowing neon vibes, friendly bowling rivalry, and loudest cheers.', 'Arcade night energy turned all the way up.'] },
  { key: '08', thumbKey: 'daily_fun_08', videoUrl: './videos/daily_fun_reel_08.mp4', cat: 'Lifestyle', tone: 'nature', tags: ['biking','park','outdoors','reels'], titles: ['Flower Path Cruiser Ride', 'Golden Park Bike Loop', 'Sunny Pedal & Laughs'], caps: ['Cruising side by side down the flower-lined park path in peak afternoon light!', 'Fresh air, wicker baskets, and pure joy on two wheels.', 'Zero traffic, just dappled shade and good company.'] },
  { key: '09', thumbKey: 'daily_fun_09', videoUrl: './videos/daily_fun_reel_09.mp4', cat: 'Lifestyle', tone: 'nature', tags: ['dog','park','happy','reels'], titles: ['Golden Retriever Fetch Joy', 'Sunny Grass & Tennis Ball', 'Happiest Pup at the Park'], caps: ['Mid-air leap for the tennis ball and pure golden retriever happiness!', 'Nothing resets your mood faster than sunny park fetch time.', 'The fastest tail wag and loudest laughs all afternoon.'] },
  { key: '10', thumbKey: 'daily_fun_10', videoUrl: './videos/daily_fun_reel_10.mp4', cat: 'Travel', tone: 'sunset', tags: ['bonfire','beach','twilight','reels'], titles: ['Twilight Beach Bonfire', 'Cozy Marshmallow Roast', 'Ocean Dusk Campfire Crew'], caps: ['Warm blankets, toasted marshmallows, and ocean waves right behind the glow!', 'That peaceful blue-hour firelight you remember all year.', 'Roasting s’mores and trading laughs as twilight rolls in.'] },
];
const REEL_AUTHORS = ['user-elena','persona-priya','user-tariq','user-hana','user-leo','user-kai','user-samira','user-nora','persona-devon','persona-maya'];
const reelOrder = DAILY_FUN_REEL_POOL.map((_, i) => i);
let rRng = seed || 1337;
for (let i = reelOrder.length - 1; i > 0; i--) {
  rRng = (Math.imul(rRng, 1664525) + 1013904223) >>> 0;
  const j = rRng % (i + 1);
  [reelOrder[i], reelOrder[j]] = [reelOrder[j], reelOrder[i]];
}
payload.dailyReels = reelOrder.map((poolIdx, pos) => {
  const b = DAILY_FUN_REEL_POOL[poolIdx];
  return {
    id: `daily-reel-${dateStr}-${String(pos + 1).padStart(2, '0')}`,
    poolKey: b.key,
    dailyNum: pos + 1,
    authorId: REEL_AUTHORS[(seed + pos * 3) % REEL_AUTHORS.length],
    title: b.titles[(seed + pos) % b.titles.length],
    cap: `${wd} vibe · ${b.caps[(seed + pos * 2) % b.caps.length]}`,
    thumbKey: b.thumbKey,
    videoUrl: b.videoUrl,
    dur: 20,
    durLabel: '0:20',
    cat: b.cat,
    tone: b.tone,
    tags: [...b.tags, 'daily', wd.toLowerCase()],
    likes: 420 + ((seed + pos * 173) % 1800),
  };
});

fs.mkdirSync(path.dirname(path.resolve(outPath)), { recursive: true });
fs.writeFileSync(outPath, JSON.stringify(payload, null, 2) + '\n', 'utf8');
console.log(`Generated ${outPath} for ${dateStr} (${payload.slots.length} slots, ${payload.dailyReels.length} dailyReels)`);
