const levels = {step:.25,correct:.46,retry:.29,break:.46,chest:.61,applause:.45};
const tracks = new Map();
const musicFiles = {explore:'lantern-trail',battle:'forest-guardian'};
let activeTrack = 'explore';
let cinematic = false;

function soundtrack(mode) {
  if (!tracks.has(mode)) {
    const track = new Audio('assets/bgm/' + musicFiles[mode] + '.mp3');
    track.loop = true;
    track.preload = 'none';
    tracks.set(mode, track);
  }
  return tracks.get(mode);
}
const clips = new Map();
let enabled = false;
let voicePlaying = false;

const preferences = {music:35,effects:70,voice:100};
const storageKey = 'kana-dungeon:audio';
try {
  const saved = JSON.parse(localStorage.getItem(storageKey));
  for (const channel of Object.keys(preferences)) {
    if (Number.isFinite(saved?.[channel]) && saved[channel] >= 0 && saved[channel] <= 100) {
      preferences[channel] = saved[channel];
    }
  }
} catch {}

function syncMusic() {
  const selected = activeTrack;
  for (const [mode, track] of tracks) if (mode !== selected) track.pause();
  if (!enabled || cinematic || document.hidden || preferences.music === 0) {
    tracks.get(selected)?.pause();
    return;
  }
  const music = soundtrack(selected);
  music.volume = preferences.music / 100 * (voicePlaying ? .22 : 1);
  if (music.paused) void music.play().catch(() => {});
}

export function startMusic() {
  enabled = true;
  syncMusic();
}

export function pauseGameAudio() {
  enabled = false;
  for (const clip of clips.values()) clip.pause();
  syncMusic();
}

export function setBattleMode(active) {
  const next = active ? 'battle' : 'explore';
  if (activeTrack === next) return;
  activeTrack = next;
  const existing = tracks.get('battle');
  if (active && existing) existing.currentTime = 0;
  syncMusic();
}

export function setCinematicMode(active) {
  cinematic = active;
  syncMusic();
}

export function duckMusic(active) {
  voicePlaying = active;
  syncMusic();
}

export function volume(channel) {
  return preferences[channel];
}

export function setVolume(channel, value) {
  preferences[channel] = value;
  try { localStorage.setItem(storageKey, JSON.stringify(preferences)); } catch {}
  for (const [name, clip] of clips) {
    clip.volume = preferences.effects / 100 * levels[name];
  }
  syncMusic();
}

export function stopEffect(name) {
  clips.get(name)?.pause();
}

export function effect(name) {
  if (!preferences.effects || document.hidden) return;
  if (!clips.has(name)) clips.set(name, new Audio('assets/sfx/' + name + '.mp3'));
  const clip = clips.get(name);
  clip.volume = preferences.effects / 100 * levels[name];
  clip.currentTime = 0;
  void clip.play().catch(() => {});
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) for (const clip of clips.values()) clip.pause();
  syncMusic();
});
