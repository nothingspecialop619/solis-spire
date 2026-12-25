const KEY = 'solis_spire_save_v1';

const DEFAULT_SAVE = {
  chapterUnlocked: 1,
  lastChapter: 1,
  echoesFound: [],
  relicsFound: [],
  bellsRung: [],
  parries: 0,
  spiritsCleared: 0,
  wardenDefeated: false,
  endlessBest: 0,
};

export function loadSave() {
  try {
    return { ...DEFAULT_SAVE, ...JSON.parse(localStorage.getItem(KEY) || '{}') };
  } catch {
    return DEFAULT_SAVE;
  }
}

export function writeSave(next) {
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {}
  return next;
}
