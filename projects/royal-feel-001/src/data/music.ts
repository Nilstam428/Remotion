// Music bed configuration. `file: null` = no music.
// Reuse a track from assets-library/music (copy into assets/audio/music) or generate one with `bun run audio`.
export interface MusicConfig {
  file: string | null;
  /** Frame of the beat drop (music is a little louder before it, ducking applies throughout). */
  dropFrame: number;
  /** Absolute frame ranges where the music has a kick → background pulses on the beat. */
  pulseRanges: [number, number][];
}

export const music: MusicConfig = {
  file: null,
  dropFrame: 0,
  pulseRanges: [],
};
