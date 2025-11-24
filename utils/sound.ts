import { SOUNDS } from '../constants';

class SoundManager {
  private audioCache: Record<string, HTMLAudioElement> = {};

  constructor() {
    // Preload sounds
    if (typeof window !== 'undefined') {
      Object.entries(SOUNDS).forEach(([key, url]) => {
        const audio = new Audio(url);
        this.audioCache[key] = audio;
      });
    }
  }

  play(effect: keyof typeof SOUNDS) {
    const audio = this.audioCache[effect];
    if (audio) {
      audio.currentTime = 0;
      audio.play().catch(e => console.warn("Audio play failed (interaction needed first)", e));
    }
  }
}

export const soundManager = new SoundManager();
