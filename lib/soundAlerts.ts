/**
 * Sound Alerts Utility
 * High-quality synthesized chimes for Daily Meal Prep Reminders and Weekly Meal Plan Suggestions.
 * Works natively on Web and Mobile browsers via the Web Audio API without requiring external audio assets.
 */

export type AlertSoundType = 'kitchen-bell' | 'dinner-chime' | 'gentle-harp' | 'timer-ping';

export interface SoundOption {
  id: AlertSoundType;
  label: string;
  emoji: string;
  description: string;
}

export const SOUND_OPTIONS: SoundOption[] = [
  {
    id: 'kitchen-bell',
    label: 'Kitchen Bell',
    emoji: '🛎️',
    description: 'Crisp bell strike with warm metallic resonance',
  },
  {
    id: 'dinner-chime',
    label: 'Dinner Chime',
    emoji: '🔔',
    description: 'Warm dual-tone chime (calling the household to eat)',
  },
  {
    id: 'gentle-harp',
    label: 'Gentle Harp',
    emoji: '🎶',
    description: 'Soft 3-tone peaceful arpeggio, calm & elegant',
  },
  {
    id: 'timer-ping',
    label: 'Timer Ping',
    emoji: '⏲️',
    description: 'Brisk modern double-ping for prep readiness',
  },
];

let audioCtx: any = null;

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  const AudioContextClass = (window as any).AudioContext || (window as any).webkitAudioContext;
  if (!AudioContextClass) return null;
  if (!audioCtx || audioCtx.state === 'closed') {
    audioCtx = new AudioContextClass();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  return audioCtx;
}

/**
 * Play a synthesized alert chime tone
 */
export function playAlertSound(soundType: AlertSoundType = 'kitchen-bell') {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    switch (soundType) {
      case 'kitchen-bell': {
        // High crisp bell strike at 880Hz (A5) with rich overtone
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(880, now);
        osc.frequency.exponentialRampToValueAtTime(860, now + 0.9);

        gain.gain.setValueAtTime(0.35, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.95);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.95);

        // Harmonic overtone for realistic metal bell ring
        const overtone = ctx.createOscillator();
        const overGain = ctx.createGain();
        overtone.type = 'triangle';
        overtone.frequency.setValueAtTime(1760, now);
        overGain.gain.setValueAtTime(0.12, now);
        overGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
        overtone.connect(overGain);
        overGain.connect(ctx.destination);
        overtone.start(now);
        overtone.stop(now + 0.45);
        break;
      }

      case 'dinner-chime': {
        // Warm dual-tone dinner bell: D5 (587.33Hz) then A5 (880Hz)
        [
          { freq: 587.33, start: now, duration: 0.65, vol: 0.28 },
          { freq: 880.0, start: now + 0.18, duration: 0.85, vol: 0.32 },
        ].forEach(({ freq, start, duration, vol }) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, start);

          gain.gain.setValueAtTime(vol, start);
          gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(start);
          osc.stop(start + duration);
        });
        break;
      }

      case 'gentle-harp': {
        // 3-tone peaceful arpeggio: C5 (523Hz), E5 (659Hz), G5 (784Hz)
        [
          { freq: 523.25, start: now, duration: 0.6, vol: 0.22 },
          { freq: 659.25, start: now + 0.14, duration: 0.65, vol: 0.24 },
          { freq: 783.99, start: now + 0.28, duration: 0.85, vol: 0.26 },
        ].forEach(({ freq, start, duration, vol }) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, start);

          gain.gain.setValueAtTime(vol, start);
          gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(start);
          osc.stop(start + duration);
        });
        break;
      }

      case 'timer-ping': {
        // Quick digital double ping at 1046.5Hz (C6)
        [
          { start: now, duration: 0.15, vol: 0.3 },
          { start: now + 0.12, duration: 0.3, vol: 0.35 },
        ].forEach(({ start, duration, vol }) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(1046.5, start);

          gain.gain.setValueAtTime(vol, start);
          gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(start);
          osc.stop(start + duration);
        });
        break;
      }
    }
  } catch (err) {
    console.warn('[SoundAlerts] Audio playback not permitted or unavailable:', err);
  }
}
