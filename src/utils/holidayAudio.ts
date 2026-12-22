let audio: AudioContext | undefined;
let music: number | undefined;
let enabled = false;
const melody = [
  64, 64, 64, 0, 64, 64, 64, 0, 64, 67, 60, 62, 64, 0, 0, 0, 65, 65, 65, 65, 65,
  64, 64, 64, 64, 62, 62, 64, 62, 0, 67, 0,
];
function tone(
  midi: number,
  duration: number,
  volume: number,
  delay = 0,
  type: OscillatorType = "sine",
) {
  if (!audio || !enabled) return;
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  const time = audio.currentTime + delay;
  oscillator.type = type;
  oscillator.frequency.value = 440 * 2 ** ((midi - 69) / 12);
  gain.gain.setValueAtTime(0.001, time);
  gain.gain.exponentialRampToValueAtTime(volume, time + 0.018);
  gain.gain.exponentialRampToValueAtTime(0.001, time + duration);
  oscillator.connect(gain).connect(audio.destination);
  oscillator.start(time);
  oscillator.stop(time + duration + 0.02);
}
export function setHolidayAudio(value: boolean) {
  enabled = value;
  if (music !== undefined) window.clearInterval(music);
  if (!enabled) return;
  audio ??= new AudioContext();
  void audio.resume().catch(() => {});
  let note = 0;
  music = window.setInterval(() => {
    const pitch = melody[note++ % melody.length];
    if (pitch) {
      tone(pitch, 0.3, 0.038, 0, "triangle");
      tone(pitch + 12, 0.17, 0.013);
    }
  }, 260);
}
export function playSound(kind: "dice" | "hop" | "buy" | "festival") {
  if (kind === "dice") {
    for (let i = 0; i < 7; i++)
      tone(43 + ((i * 13) % 17), 0.08, 0.045, i * 0.09, "triangle");
  } else if (kind === "hop") {
    tone(58, 0.07, 0.025);
    tone(72, 0.07, 0.017, 0.025);
  } else {
    const notes =
      kind === "festival" ? [72, 76, 79, 84, 88, 91] : [72, 76, 79, 84];
    notes.forEach((note, i) => tone(note, 0.52, 0.074, i * 0.07));
  }
}
