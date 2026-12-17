import {kanji} from './kanji-data.js';
import {strokes as strokePaths} from './kanji-strokes.js';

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

// --- Flashcards kanji (US3) : deux sens, limitées aux kanji appris ---
// Même forme de carte que les kana ({char, r}) ; le sens est choisi côté UI (reverse).
export function kanjiStudyCards(learned, group = 'Toutes', reverse = false) {
  const set = new Set(learned);
  const cards = inventory
      .filter(k => set.has(k.char) && (group === 'Toutes' || k.lesson === group))
      .map(k => ({char: k.char, r: [...k.reads, k.meaning].filter(Boolean).join(' · ')}));
  if (!reverse) return cards;
  // Même motif que les kana : une lecture peut correspondre à plusieurs caractères.
  const byReading = new Map();
  for (const card of cards) {
    const key = card.r || '(sans lecture)';
    const previous = byReading.get(key);
    byReading.set(key, previous ? {...card, char: previous.char + '・' + card.char} : card);
  }
  return [...byReading.values()];
}

// --- Pratique du tracé (US2) : guide d'ordre des traits + canvas libre ---

export const hasStrokes = char => Object.hasOwn(strokePaths, char);

const gridMarkup =
    '<g class="guide-grid"><line x1="512" y1="0" x2="512" y2="1024"/>' +
    '<line x1="0" y1="512" x2="1024" y2="512"/>' +
    '<line x1="0" y1="0" x2="1024" y2="1024"/><line x1="1024" y1="0" x2="0" y2="1024"/>' +
    '<rect x="0" y="0" width="1024" height="1024"/></g>';

// Guide d'ordre des traits : un contour SVG par trait, ordre d'écriture,
// révélés séquentiellement par CSS (animation-delay inline). Dégradation propre :
// contour vide (damier seul) si le caractère est absent de kanji-strokes.js.
export function guideSvg(char) {
  const paths = strokePaths[char] || [];
  return `<svg class="guide" viewBox="-40 -40 1104 1104" role="img" aria-label="Ordre des traits de ${char}">` +
      gridMarkup +
      paths.map((d, i) => `<path d="${d}" pathLength="1" style="animation-delay:${(i * .5).toFixed(2)}s"/>`).join('') +
      '</svg>';
}

const cssVar = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

// Damier 田 + tracé libre au canvas (Pointer Events : tactile et souris).
export function drawPracticeGrid(canvas) {
  const ctx = canvas.getContext('2d'), s = canvas.width;
  ctx.clearRect(0, 0, s, s);
  ctx.save();
  ctx.strokeStyle = cssVar('--border') || '#555';
  ctx.lineWidth = 2;
  ctx.setLineDash([14, 14]);
  ctx.beginPath();
  ctx.moveTo(s / 2, 0); ctx.lineTo(s / 2, s);
  ctx.moveTo(0, s / 2); ctx.lineTo(s, s / 2);
  ctx.moveTo(0, 0); ctx.lineTo(s, s);
  ctx.moveTo(s, 0); ctx.lineTo(0, s);
  ctx.stroke();
  ctx.restore();
}

export function bindTracing(canvas, opts) {
  if (canvas.dataset.bound) return;
  canvas.dataset.bound = '1';
  const ctx = canvas.getContext('2d');
  ctx.lineCap = ctx.lineJoin = 'round';
  const ink = cssVar('--foreground') || '#000';
  let drawing = false;
  const pos = e => {
    const r = canvas.getBoundingClientRect();
    return [(e.clientX - r.left) / r.width * canvas.width, (e.clientY - r.top) / r.height * canvas.width];
  };
  canvas.addEventListener('pointerdown', e => {
    if (e.button > 0) return;
    drawing = true;
    canvas.setPointerCapture(e.pointerId);
    const [x, y] = pos(e);
    ctx.save();
    ctx.globalCompositeOperation = opts.erase() ? 'destination-out' : 'source-over';
    ctx.strokeStyle = ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.arc(x, y, opts.erase() ? 26 : 9, 0, 7);
    ctx.fill();
    ctx.restore();
    e.preventDefault();
  });
  canvas.addEventListener('pointermove', e => {
    if (!drawing) return;
    const [x, y] = pos(e);
    ctx.save();
    ctx.globalCompositeOperation = opts.erase() ? 'destination-out' : 'source-over';
    ctx.strokeStyle = ink;
    ctx.lineWidth = opts.erase() ? 52 : 18;
    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.restore();
    e.preventDefault();
  });
  const stop = () => { drawing = false; };
  canvas.addEventListener('pointerup', stop);
  canvas.addEventListener('pointercancel', stop);
}