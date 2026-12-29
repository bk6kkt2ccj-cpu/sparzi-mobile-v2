export interface ReelPianoSong {
  id: string;
  title: string;
  key: string;
  bpm: number;
  feel: 'arpeggio' | 'waltz' | 'cradle' | 'nocturne' | 'broken';
  chords: readonly (readonly number[])[];
  melody: readonly (readonly number[])[];
}

/**
 * Ten original, distinct peaceful & calming piano compositions for Sparzi Reels (0:30).
 * MIDI notes sit in warm felt-piano registers (C2..G5).
 */
export const REEL_PIANO_SONGS: readonly ReelPianoSong[] = [
  {
    id: 'moonlight-meadow',
    title: 'Moonlight Meadow',
    key: 'C major',
    bpm: 66,
    feel: 'arpeggio',
    chords: [[48, 55, 60, 64], [45, 52, 57, 60], [41, 48, 53, 57], [43, 50, 55, 59]],
    melody: [[72, 76, 74, 72], [69, 72, 76, 74], [69, 72, 69, 67], [67, 71, 74, 72]],
  },
  {
    id: 'rain-on-glass',
    title: 'Rain on Glass',
    key: 'D major',
    bpm: 60,
    feel: 'nocturne',
    chords: [[50, 57, 62, 66], [47, 54, 59, 62], [43, 50, 55, 59], [45, 52, 57, 61]],
    melody: [[74, 78, 76, 74], [71, 74, 73, 69], [67, 71, 74, 71], [69, 73, 76, 73]],
  },
  {
    id: 'golden-stillness',
    title: 'Golden Stillness',
    key: 'F major',
    bpm: 72,
    feel: 'cradle',
    chords: [[41, 48, 53, 57], [48, 55, 60, 64], [46, 53, 58, 62], [45, 52, 57, 60]],
    melody: [[69, 72, 77, 76], [72, 76, 79, 76], [70, 74, 77, 74], [69, 72, 76, 72]],
  },
  {
    id: 'twilight-harbor',
    title: 'Twilight Harbor',
    key: 'G major',
    bpm: 58,
    feel: 'broken',
    chords: [[43, 50, 55, 59], [40, 47, 52, 55], [48, 55, 60, 64], [45, 52, 57, 62]],
    melody: [[71, 74, 79, 76], [71, 74, 76, 71], [72, 76, 79, 76], [74, 72, 71, 69]],
  },
  {
    id: 'morning-dew',
    title: 'Morning Dew',
    key: 'Eb major',
    bpm: 74,
    feel: 'arpeggio',
    chords: [[51, 58, 63, 67], [48, 55, 60, 63], [44, 51, 56, 60], [46, 53, 58, 62]],
    melody: [[75, 79, 77, 75], [72, 75, 79, 77], [72, 75, 72, 70], [70, 74, 77, 75]],
  },
  {
    id: 'quiet-pines',
    title: 'Quiet Pines',
    key: 'Bb major',
    bpm: 64,
    feel: 'waltz',
    chords: [[46, 53, 58, 62], [43, 50, 55, 58], [51, 58, 63, 67], [41, 48, 53, 57]],
    melody: [[70, 74, 77], [70, 74, 72], [75, 74, 70], [69, 72, 74]],
  },
  {
    id: 'cloud-drift',
    title: 'Cloud Drift',
    key: 'A major',
    bpm: 65,
    feel: 'cradle',
    chords: [[45, 52, 57, 61], [42, 49, 54, 57], [50, 57, 62, 66], [40, 47, 52, 56]],
    melody: [[73, 76, 78, 76], [71, 73, 76, 73], [74, 78, 81, 78], [71, 73, 76, 74]],
  },
  {
    id: 'starlight-lullaby',
    title: 'Starlight Lullaby',
    key: 'Ab major',
    bpm: 56,
    feel: 'nocturne',
    chords: [[44, 51, 56, 60], [41, 48, 53, 56], [49, 56, 61, 65], [43, 51, 55, 58]],
    melody: [[68, 72, 75, 73], [68, 72, 75, 72], [73, 77, 80, 77], [75, 73, 72, 70]],
  },
  {
    id: 'lantern-reflection',
    title: 'Lantern Reflection',
    key: 'E major',
    bpm: 69,
    feel: 'broken',
    chords: [[40, 47, 52, 56], [49, 56, 61, 64], [45, 52, 57, 61], [47, 54, 59, 63]],
    melody: [[76, 75, 73, 71], [73, 76, 80, 76], [73, 76, 75, 73], [71, 75, 78, 76]],
  },
  {
    id: 'soft-horizon',
    title: 'Soft Horizon',
    key: 'Db major',
    bpm: 62,
    feel: 'waltz',
    chords: [[49, 56, 61, 65], [46, 53, 58, 61], [42, 49, 54, 58], [44, 51, 56, 60]],
    melody: [[73, 77, 80], [70, 73, 77], [70, 73, 75], [72, 75, 77]],
  },
];

export function midiToFreq(midi: number): number {
  const safe = Number.isFinite(midi) ? midi : 60;
  return Math.round(440 * 2 ** ((safe - 69) / 12) * 100) / 100;
}

export function getReelPianoSong(slideIdx: number, sessionOffset: number = 0): ReelPianoSong {
  const len = REEL_PIANO_SONGS.length;
  const idx = Math.abs(Math.floor(slideIdx) + Math.floor(sessionOffset)) % len;
  return REEL_PIANO_SONGS[idx];
}
