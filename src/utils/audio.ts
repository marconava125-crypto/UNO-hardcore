// Web Audio API procedural sound engine

let audioCtx: AudioContext | null = null;
let isMuted: boolean = false;
let audioUnlocked: boolean = false;

export function unlockAudio() {
  if (typeof window === 'undefined') return;
  const ctx = getAudioContext();
  if (ctx && ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  // Play a silent 1-sample buffer to unlock AudioContext on iOS WebKit
  if (ctx && !audioUnlocked) {
    try {
      const buffer = ctx.createBuffer(1, 1, 22050);
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);
      source.start(0);
      audioUnlocked = true;
    } catch {
      // ignore
    }
  }

  // Pre-prime SpeechSynthesis for iOS Safari / Android
  if ('speechSynthesis' in window) {
    try {
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }
      window.speechSynthesis.getVoices();
    } catch {
      // ignore
    }
  }
}

// Auto-register touch/click interaction listeners to immediately unlock mobile audio
if (typeof window !== 'undefined') {
  const events = ['touchstart', 'touchend', 'pointerdown', 'click', 'keydown'];
  const onUserGesture = () => {
    unlockAudio();
  };
  events.forEach((evt) => {
    window.addEventListener(evt, onUserGesture, { capture: true, passive: true });
  });

  if ('speechSynthesis' in window) {
    window.speechSynthesis.onvoiceschanged = () => {
      try {
        window.speechSynthesis.getVoices();
      } catch {
        // ignore
      }
    };
  }
}

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  try {
    if (!audioCtx) {
      const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioContextClass) {
        audioCtx = new AudioContextClass();
      }
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
  } catch (err) {
    console.warn('AudioContext error:', err);
    return null;
  }
  return audioCtx;
}

export function toggleMute(): boolean {
  isMuted = !isMuted;
  return isMuted;
}

export function getIsMuted(): boolean {
  return isMuted;
}

export function playCardSound() {
  if (isMuted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'triangle';
  osc.frequency.setValueAtTime(320, now);
  osc.frequency.exponentialRampToValueAtTime(140, now + 0.12);

  gain.gain.setValueAtTime(0.3, now);
  gain.gain.exponentialRampToValueAtTime(0.01, now + 0.12);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + 0.12);
}

export function playDrawSound() {
  if (isMuted) return;
  // Canine bark on eating/drawing cards
  playDogBarkSound(2);
}

/**
 * Realistic procedural canine dog bark ("¡Guau! ¡Guau!")
 */
export function playDogBarkSound(barks: number = 2) {
  if (isMuted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const startTime = ctx.currentTime;

  for (let i = 0; i < barks; i++) {
    const t = startTime + i * 0.17;

    // Breath puff noise burst
    try {
      const bufferSize = Math.floor(ctx.sampleRate * 0.04);
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      for (let j = 0; j < bufferSize; j++) {
        output[j] = Math.random() * 2 - 1;
      }
      const whiteNoise = ctx.createBufferSource();
      whiteNoise.buffer = noiseBuffer;
      const noiseFilter = ctx.createBiquadFilter();
      noiseFilter.type = 'bandpass';
      noiseFilter.frequency.setValueAtTime(600, t);
      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(0.12, t);
      noiseGain.gain.exponentialRampToValueAtTime(0.01, t + 0.04);
      whiteNoise.connect(noiseFilter);
      noiseFilter.connect(noiseGain);
      noiseGain.connect(ctx.destination);
      whiteNoise.start(t);
    } catch {
      // Fallback
    }

    // Vocal tract filter (canine bark formant)
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(540, t);
    filter.frequency.exponentialRampToValueAtTime(290, t + 0.12);
    filter.Q.setValueAtTime(3.5, t);

    // Vocal pitch oscillator
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(420, t);
    osc.frequency.exponentialRampToValueAtTime(170, t + 0.13);

    // Amplitude envelope
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0, t);
    gain.gain.linearRampToValueAtTime(0.42, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.01, t + 0.14);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(t);
    osc.stop(t + 0.14);

    // Deep chest body harmonic
    const subOsc = ctx.createOscillator();
    subOsc.type = 'triangle';
    subOsc.frequency.setValueAtTime(240, t);
    subOsc.frequency.exponentialRampToValueAtTime(120, t + 0.12);

    const subGain = ctx.createGain();
    subGain.gain.setValueAtTime(0.25, t);
    subGain.gain.exponentialRampToValueAtTime(0.01, t + 0.12);

    subOsc.connect(subGain);
    subGain.connect(ctx.destination);

    subOsc.start(t);
    subOsc.stop(t + 0.12);
  }
}

export function playJumpInSound() {
  if (isMuted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  // Electric energetic zap
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(800, now);
  osc.frequency.exponentialRampToValueAtTime(250, now + 0.18);
  gain.gain.setValueAtTime(0.3, now);
  gain.gain.exponentialRampToValueAtTime(0.01, now + 0.18);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.18);
}

export function playChainSound(stackCount: number) {
  if (isMuted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const baseFreq = 220 + Math.min(stackCount * 40, 500);

  [baseFreq, baseFreq * 1.25, baseFreq * 1.5].forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, now + idx * 0.05);

    gain.gain.setValueAtTime(0.15, now + idx * 0.05);
    gain.gain.exponentialRampToValueAtTime(0.01, now + idx * 0.05 + 0.25);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now + idx * 0.05);
    osc.stop(now + idx * 0.05 + 0.25);
  });
}

export function playPlus16LegendarySound() {
  if (isMuted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  
  // Power bass drop + shimmering high synths
  const oscBass = ctx.createOscillator();
  const gainBass = ctx.createGain();
  oscBass.type = 'sawtooth';
  oscBass.frequency.setValueAtTime(150, now);
  oscBass.frequency.exponentialRampToValueAtTime(40, now + 0.8);
  gainBass.gain.setValueAtTime(0.4, now);
  gainBass.gain.exponentialRampToValueAtTime(0.01, now + 0.8);
  oscBass.connect(gainBass);
  gainBass.connect(ctx.destination);
  oscBass.start(now);
  oscBass.stop(now + 0.8);

  // Power chord
  const freqs = [330, 415, 495, 660, 830];
  freqs.forEach((f, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(f, now + 0.1);
    osc.frequency.exponentialRampToValueAtTime(f * 1.5, now + 0.9);
    gain.gain.setValueAtTime(0.1, now + 0.1);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + 0.1 + i * 0.04);
    osc.stop(now + 0.9);
  });
}

/**
 * Vocal speech synthesis in Mexican/Latin Spanish with robust mobile fallback
 */
function speakTauntPhrase(phrase: string) {
  if (isMuted || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    if (window.speechSynthesis.paused) {
      window.speechSynthesis.resume();
    }
    window.speechSynthesis.cancel();

    // 25ms timeout fixes iOS Safari bug where speak immediately after cancel is silently dropped
    setTimeout(() => {
      try {
        const utterance = new SpeechSynthesisUtterance(phrase);
        utterance.lang = 'es-MX';
        utterance.rate = 1.05;
        utterance.pitch = 1.2;
        utterance.volume = 1.0;

        const voices = window.speechSynthesis.getVoices();
        // Priority: Mexican Spanish -> Latin American Spanish -> Any Spanish -> default
        const esVoice =
          voices.find((v) => v.lang === 'es-MX' || v.lang === 'es_MX') ||
          voices.find((v) => v.lang.startsWith('es-419') || v.lang.startsWith('es-US')) ||
          voices.find((v) => v.lang.startsWith('es') || v.lang.includes('ES') || v.lang.includes('MX'));
        if (esVoice) utterance.voice = esVoice;

        window.speechSynthesis.speak(utterance);
      } catch (err) {
        console.warn('SpeechSynthesis error:', err);
      }
    }, 25);
  } catch {
    // Graceful fallback if iframe sandbox restricts speech synthesis
  }
}

/**
 * Cartoon crunch / munch / bite effect
 */
function playCartoonCrunch(ctx: AudioContext, startTime: number) {
  try {
    // Noise crunch
    const bufferSize = Math.floor(ctx.sampleRate * 0.08);
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      output[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.02));
    }
    const whiteNoise = ctx.createBufferSource();
    whiteNoise.buffer = noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1400, startTime);
    filter.Q.setValueAtTime(2.0, startTime);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.28, startTime);
    gain.gain.exponentialRampToValueAtTime(0.01, startTime + 0.08);

    whiteNoise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    whiteNoise.start(startTime);

    // Chomp pitch drop
    const osc = ctx.createOscillator();
    const oscGain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(380, startTime);
    osc.frequency.exponentialRampToValueAtTime(130, startTime + 0.09);

    oscGain.gain.setValueAtTime(0.35, startTime);
    oscGain.gain.exponentialRampToValueAtTime(0.01, startTime + 0.09);

    osc.connect(oscGain);
    oscGain.connect(ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + 0.09);
  } catch {
    // Fallback
  }
}

/**
 * Cartoon swallowing / gulp sound ("glup!")
 */
function playCartoonGulp(ctx: AudioContext, startTime: number) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const filter = ctx.createBiquadFilter();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(210, startTime);
  osc.frequency.exponentialRampToValueAtTime(540, startTime + 0.08);
  osc.frequency.exponentialRampToValueAtTime(320, startTime + 0.14);

  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(700, startTime);
  filter.Q.setValueAtTime(5.0, startTime);

  gain.gain.setValueAtTime(0.0, startTime);
  gain.gain.linearRampToValueAtTime(0.32, startTime + 0.03);
  gain.gain.exponentialRampToValueAtTime(0.01, startTime + 0.14);

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);

  osc.start(startTime);
  osc.stop(startTime + 0.14);
}

/**
 * Cheeky cartoon slide whistle down-and-up teasing effect
 */
function playCartoonSlideWhistle(ctx: AudioContext, startTime: number) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'sine';
  // Slidewhistle taunt tease
  osc.frequency.setValueAtTime(580, startTime);
  osc.frequency.exponentialRampToValueAtTime(280, startTime + 0.16);
  osc.frequency.exponentialRampToValueAtTime(680, startTime + 0.32);

  gain.gain.setValueAtTime(0.0, startTime);
  gain.gain.linearRampToValueAtTime(0.28, startTime + 0.02);
  gain.gain.setValueAtTime(0.28, startTime + 0.22);
  gain.gain.exponentialRampToValueAtTime(0.01, startTime + 0.34);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(startTime);
  osc.stop(startTime + 0.34);
}

/**
 * Dramatic orchestral shock boom / gong hit for huge penalties
 */
function playDramaticShockHit(ctx: AudioContext, startTime: number) {
  // Heavy low sub-bass explosion
  const bass = ctx.createOscillator();
  const bassGain = ctx.createGain();
  bass.type = 'sawtooth';
  bass.frequency.setValueAtTime(120, startTime);
  bass.frequency.exponentialRampToValueAtTime(35, startTime + 0.7);
  bassGain.gain.setValueAtTime(0.5, startTime);
  bassGain.gain.exponentialRampToValueAtTime(0.01, startTime + 0.7);

  bass.connect(bassGain);
  bassGain.connect(ctx.destination);
  bass.start(startTime);
  bass.stop(startTime + 0.7);

  // Dissonant dramatic shock chord
  const chord = [138.59, 164.81, 196.00, 277.18, 329.63, 415.30];
  chord.forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, startTime);
    gain.gain.setValueAtTime(0.12, startTime);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.6 + idx * 0.03);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1600, startTime);
    filter.frequency.exponentialRampToValueAtTime(300, startTime + 0.6);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(startTime);
    osc.stop(startTime + 0.65);
  });
}

/**
 * Resonant canine wolf howl / greedy cry
 */
function playWolfHowl(ctx: AudioContext, startTime: number) {
  const osc = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();

  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(320, startTime);
  osc.frequency.exponentialRampToValueAtTime(520, startTime + 0.35);
  osc.frequency.exponentialRampToValueAtTime(260, startTime + 0.85);

  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(650, startTime);
  filter.frequency.exponentialRampToValueAtTime(950, startTime + 0.35);
  filter.frequency.exponentialRampToValueAtTime(450, startTime + 0.85);
  filter.Q.setValueAtTime(4.0, startTime);

  gain.gain.setValueAtTime(0.0, startTime);
  gain.gain.linearRampToValueAtTime(0.28, startTime + 0.1);
  gain.gain.setValueAtTime(0.26, startTime + 0.45);
  gain.gain.exponentialRampToValueAtTime(0.01, startTime + 0.85);

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);

  osc.start(startTime);
  osc.stop(startTime + 0.85);
}

/**
 * CUSTOM TAUNT 1: '¡Come perro!' (1-3 cartas comidas)
 * Bone crunch bite + 2 snappy canine barks + comical taunt twang + Spanish voice
 */
export function playComePerroSound() {
  if (isMuted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;

  // 1. Double crunchy bite
  playCartoonCrunch(ctx, now);
  playCartoonCrunch(ctx, now + 0.12);

  // 2. Playful dog barks starting right after crunch
  setTimeout(() => {
    playDogBarkSound(2);
  }, 180);

  // 3. Comic twang
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(330, now + 0.32);
  osc.frequency.exponentialRampToValueAtTime(660, now + 0.48);
  gain.gain.setValueAtTime(0.18, now + 0.32);
  gain.gain.exponentialRampToValueAtTime(0.01, now + 0.5);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now + 0.32);
  osc.stop(now + 0.5);

  // 4. Vocal taunt
  speakTauntPhrase('¡Come perro!');
}

/**
 * CUSTOM TAUNT 2: '¡No llenas perrita!' (4-6 cartas comidas)
 * 3 rapid gulps + cartoon slide whistle taunt + 3 sassy yapping barks + Spanish voice
 */
export function playNoLlenasPerritaSound() {
  if (isMuted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;

  // 1. Triple rapid greedy gulps
  playCartoonGulp(ctx, now);
  playCartoonGulp(ctx, now + 0.1);
  playCartoonGulp(ctx, now + 0.2);

  // 2. Sarcastic cartoon slide whistle
  playCartoonSlideWhistle(ctx, now + 0.18);

  // 3. 3 fast yapping dog barks
  setTimeout(() => {
    playDogBarkSound(3);
  }, 260);

  // 4. Vocal taunt
  speakTauntPhrase('¡No llenas perrita!');
}

/**
 * CUSTOM TAUNT 3: '¡QUE GOLOSA!' (> 6 cartas comidas)
 * Massive dramatic shock boom hit + 5-chomp avalanche + wolf howl + loud Spanish voice
 */
export function playQueGolosaSound() {
  if (isMuted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;

  // 1. Dramatic shock boom
  playDramaticShockHit(ctx, now);

  // 2. Greedy munching avalanche (5 rapid crunches)
  for (let i = 0; i < 5; i++) {
    playCartoonCrunch(ctx, now + 0.08 + i * 0.07);
  }

  // 3. Dramatic canine howling
  playWolfHowl(ctx, now + 0.28);

  // 4. Climax dog barks
  setTimeout(() => {
    playDogBarkSound(4);
  }, 450);

  // 5. Loud vocal taunt
  speakTauntPhrase('¡Qué golosa!');
}

/**
 * Dispatcher for eating taunt tiers
 */
export function playTauntSound(tier: 'tier1' | 'tier2' | 'tier3') {
  if (isMuted) return;

  if (tier === 'tier1') {
    playComePerroSound();
  } else if (tier === 'tier2') {
    playNoLlenasPerritaSound();
  } else {
    playQueGolosaSound();
  }
}

export function playUnoAlertSound() {
  if (isMuted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  [880, 1100].forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(freq, now + idx * 0.1);
    gain.gain.setValueAtTime(0.25, now + idx * 0.1);
    gain.gain.exponentialRampToValueAtTime(0.01, now + idx * 0.1 + 0.2);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + idx * 0.1);
    osc.stop(now + idx * 0.1 + 0.2);
  });
}

export function playVictorySound() {
  if (isMuted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const melody = [523.25, 659.25, 783.99, 1046.50];
  melody.forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now + idx * 0.15);
    gain.gain.setValueAtTime(0.3, now + idx * 0.15);
    gain.gain.exponentialRampToValueAtTime(0.01, now + idx * 0.15 + 0.4);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + idx * 0.15);
    osc.stop(now + idx * 0.15 + 0.4);
  });
}
