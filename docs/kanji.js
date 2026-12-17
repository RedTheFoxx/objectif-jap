import {kanji} from './kanji-data.js';

// --- Registre (US1) : aides purs dérivés de l'inventaire généré + état utilisateur ---

const lessonRank = (a, b) => a === 'Compl.' ? 1 : b === 'Compl.' ? -1 : +a.slice(1) - +b.slice(1);

export const inventory = kanji; // trié par semaine puis caractère (kanji-data.js)
export const byChar = new Map(kanji.map(k => [k.char, k]));
export const lessons = [...new Set(kanji.map(k => k.lesson))].sort(lessonRank);

export const lessonLabel = lesson =>
    lesson === 'Compl.' ? 'Complémentaire' :
    +lesson.slice(1) <= 12 ? 'Genki I · ' + lesson : 'Genki II · ' + lesson;

export function filterInventory(query = '', lesson = 'Toutes') {
  const q = query.trim().toLowerCase();
  return kanji.filter(k =>
      (lesson === 'Toutes' || k.lesson === lesson) &&
      (!q || k.char.includes(query.trim()) ||
       k.reads.some(r => r.toLowerCase().includes(q)) ||
       k.meaning.toLowerCase().includes(q) || k.word.toLowerCase().includes(q)));
}

export function groupByLesson(list) {
  const groups = new Map();
  for (const k of list) {
    if (!groups.has(k.lesson)) groups.set(k.lesson, []);
    groups.get(k.lesson).push(k);
  }
  return [...groups.entries()].sort((a, b) => lessonRank(a[0], b[0]))
      .map(([lesson, entries]) => ({lesson, entries}));
}

// KanjiAppris (data-model.md) : valeur normalisée {w, date, written} à l'écriture.
const entry = week => ({w: week, date: new Date().toISOString().slice(0, 10), written: false});

export const isLearned = (state, char) => Object.hasOwn(state.kanjiLearned, char);

// Marquage/démarquage normalisés : retourne l'entrée créée, ou null si démarqué.
// Le démarquage purge aussitôt les résultats flashcards du caractère (règle de sanitisation).
export function toggleLearned(state, char, week) {
  if (isLearned(state, char)) {
    delete state.kanjiLearned[char];
    delete state.kanjiKnown[char];
    delete state.kanjiKnownReverse[char];
    return null;
  }
  state.kanjiLearned[char] = entry(week);
  return state.kanjiLearned[char];
}

export function toggleWritten(state, char) {
  const e = state.kanjiLearned[char];
  if (!e) return false;
  e.written = !e.written;
  return e.written;
}

// Caractères appris présents dans l'inventaire curé (les orphelins sont conservés
// mais n'entrent pas dans les compteurs ni les paquets — règle data-model.md).
export const learnedChars = state => Object.keys(state.kanjiLearned).filter(c => byChar.has(c));