let audio: AudioContext | undefined;
export function playSound(
  type: "key" | "error" | "hit" | "special" | "start",
  enabled: boolean,
) {
  if (!enabled) return;
  try {
    audio ??= new AudioContext();
    if (audio.state === "suspended") void audio.resume();
    const o = audio.createOscillator(),
      g = audio.createGain();
    o.connect(g);
    g.connect(audio.destination);
    o.type = type === "hit" ? "sawtooth" : "square";
    const freq = { key: 540, error: 150, hit: 95, special: 240, start: 660 }[
      type
    ];
    o.frequency.setValueAtTime(freq, audio.currentTime);
    o.frequency.exponentialRampToValueAtTime(
      type === "special" ? 880 : freq * 0.5,
      audio.currentTime + 0.09,
    );
    g.gain.setValueAtTime(type === "key" ? 0.018 : 0.045, audio.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.12);
    o.start();
    o.stop(audio.currentTime + 0.13);
  } catch {
    /* Audio support is optional */
  }
}
