import {months, weeks} from './data.js';
const DAY = 86400000, start = Date.UTC(2026, 10, 23);
export const dateAt = (w, day = 0) => new Date(start + ((w - 1) * 7 + day) * DAY);
export const weekEnd = w => dateAt(w, w === 58 ? 4 : 6);
export const fmt = (d, options) => d.toLocaleDateString('fr-FR', {...options, timeZone: 'UTC'});
export const today =
    new Date(new Intl.DateTimeFormat('sv-SE', {timeZone: 'Europe/Paris'}).format(new Date()) + 'T00:00:00Z');
export const current = Math.max(1, Math.floor((today - start) / (7 * DAY)) + 1);
export const phase = w => w <= 6 ? 'Pré-rentrée' :
    w <= 31                      ? 'Semestre 1' :
    w === 32                     ? 'Transition' :
    w <= 58                      ? 'Semestre 2' :
                                   'Prolongation';
export const pad = n => String(n).padStart(2, '0');
// Index de la ligne mensuelle correspondant à une semaine (0 = Pré-rentrée).
export const monthOfWeek = w => w <= 6 ? 0 : w > weeks.length ? months.length : dateAt(w).getUTCMonth() + 1;
// Avancement kanji : appris cumulés vs cibles mensuelles cumulées (data.js export months).
export const kanjiProgress = s => months.map((row, i) => ({
    label: row[0],
    target: +row[2] || 0,
    learned: Object.values(s.kanjiLearned).filter(e => monthOfWeek(e.w) <= i).length
}));
export const range = (w, year = true, month = 'long') => {
  const a = dateAt(w), b = weekEnd(w);
  const first = fmt(a, {day: 'numeric', ...(a.getUTCMonth() !== b.getUTCMonth() ? {month} : {})});
  return first + ' – ' + fmt(b, {day: 'numeric', month, ...(year ? {year: 'numeric'} : {})});
};
export const labels = ['Cours et grammaire', 'Kanji et lecture', 'Pratique orale et écrite', 'Validation'];
const recurring = [
  ['Grammaire', 'Faire les exercices Genki, transformer 3 à 5 phrases après analyse et compléter le tableau de conjugaison.'],
  ['Lecture', 'Lire un texte adapté, répondre aux questions et relire sans traduire mot à mot.'],
  ['Écriture', 'Rédiger et corriger un texte, puis travailler le thème et la version.'],
  ['Oral', 'Écouter sans transcription, répondre aux questions et dialoguer avec Hakai.'],
  ['Évaluation', 'Passer un mini-test sans aide, le corriger et relever les points faibles.']
];
export const items = weeks.flatMap((row, i) => {
  const w = i + 1;
  const specific = row.map((text, k) => ({
    id: w + '-' + k, w, k, text, label: k === 1 && w <= 3 ? 'Lecture et écriture' : labels[k]
  }));
  if (w < 7 || [18, 30, 31, 32, 37, 44, 53, 54, 55, 56, 57, 58].includes(w)) return specific;
  return specific.concat(recurring.map(
      ([label, text], j) => ({id: w + '-' + (j + 4), w, k: j + 4, label: 'TD · ' + label, text})));
});
export const fixed = '3-3';
export const due = (s, t) => s.moves[t.id] || t.w;
export const weekItems = (s, w) => items.filter(t => due(s, t) === w);
export const lastWeek = s => Math.max(58, ...Object.values(s.moves));
export const doneWeek = (s, w) => items.filter(t => t.w === w).every(t => s.done[t.id]);
export function planMove(s, t, target, cascade) {
  const from = due(s, t);
  return items
      .filter(x => x.id !== fixed && !s.done[x.id] && (x.id === t.id || (cascade && due(s, x) >= from)))
      .map(x => [x.id, due(s, x) + target - from]);
}
const events = [
  [3, 3, 'Examen des kana', 'Examen', 'Hiragana et katakana · 45 à 60 min'],
  [18, 0, 'Partiels du semestre 1', 'Partiels', 'Genki I · L1 à L7 étudiées'],
  [30, 3, 'Examen blanc N5', 'Entraînement', 'Genki I · entraînement chronométré'],
  [31, 0, 'Examens du semestre 1', 'Examen', 'Genki I · écrit, lecture, écoute et oral'],
  [44, 0, 'Partiels du semestre 2', 'Partiels', 'L13 à L18 et notions réellement étudiées'],
  [53, 0, 'Premier blanc N4', 'Entraînement', 'Genki II · diagnostic détaillé'],
  [55, 1, 'Entraînement N4 ciblé', 'Entraînement', 'Deuxième entraînement ou sections faibles'],
  [56, 0, 'Examens du semestre 2', 'Examen', 'Genki I et II · conversation, rédaction et exposé'],
  [58, 0, 'Bilan annuel', 'Bilan', 'Inventaire des compétences et remédiation']
];
export function milestones(s) {
  return events
      .map(([w, k, title, type, info]) => {
        const id = w + '-' + k, n = s.moves[id] || w, exact = id === fixed;
        return {
          id,
          title,
          type,
          info,
          w: n,
          date: dateAt(n, exact ? 6 : 0),
          end: weekEnd(n),
          exact,
          done: !!s.done[id]
        };
      })
      .sort((a, b) => a.date - b.date);
}
export const rhythm = [
  ['Lundi', 'Grammaire et exercices', 45], ['Mardi', 'Kanji et lecture', 45],
  ['Mercredi', 'Analyse syntaxique et conjugaison', 45], ['Jeudi', 'Compréhension et expression orale', 45],
  ['Vendredi', 'Rédaction et traduction', 45], ['Samedi', 'Conversation vocale avec Hakai', 30],
  ['Dimanche', 'Évaluation et consolidation', 30]
];
