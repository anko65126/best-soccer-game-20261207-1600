// Small synthesized match sounds: whistle, kicks and a goal roar. No audio files.

export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    return ctx;
  }

  function tone(freq, seconds, type = 'sine', gainValue = 0.08, slideTo = null) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    if (ac.state === 'suspended') ac.resume();
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    const now = ac.currentTime;
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + seconds);
    gain.gain.setValueAtTime(gainValue, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
    osc.connect(gain).connect(ac.destination);
    osc.start(now);
    osc.stop(now + seconds);
  }

  function noise(seconds, gainValue = 0.05) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    if (ac.state === 'suspended') ac.resume();
    const buffer = ac.createBuffer(1, Math.floor(ac.sampleRate * seconds), ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
    const source = ac.createBufferSource();
    source.buffer = buffer;
    const filter = ac.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 900;
    const gain = ac.createGain();
    gain.gain.value = gainValue;
    source.connect(filter).connect(gain).connect(ac.destination);
    source.start();
  }

  return {
    unlock() { ensure(); },
    toggleMute() { muted = !muted; return muted; },
    get muted() { return muted; },
    whistle(long = false) {
      tone(2200, long ? 0.7 : 0.22, 'square', 0.03, 2100);
      if (long) setTimeout(() => tone(2200, 0.5, 'square', 0.03, 2100), 260);
    },
    kick() { tone(120, 0.09, 'sine', 0.12, 60); },
    shot() { tone(160, 0.14, 'sine', 0.16, 50); noise(0.12, 0.04); },
    tackle() { noise(0.08, 0.05); },
    save() { tone(300, 0.12, 'triangle', 0.1, 180); },
    post() { tone(880, 0.3, 'sine', 0.08, 840); },
    goal(forPlayer) {
      if (forPlayer) {
        tone(523, 0.16, 'triangle', 0.1);
        setTimeout(() => tone(659, 0.16, 'triangle', 0.1), 120);
        setTimeout(() => tone(784, 0.34, 'triangle', 0.12), 240);
        noise(0.9, 0.07);
      } else {
        tone(392, 0.25, 'triangle', 0.08, 330);
        noise(0.4, 0.04);
      }
    },
  };
}
