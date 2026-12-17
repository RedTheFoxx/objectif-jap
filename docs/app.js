import {months, topics, weeks} from './data.js';
import {kanji} from './kanji-data.js';
import {icon} from './icons.js';
import {decks, shuffle, studyCards} from './kana.js';
import {
  bindTracing,
  byChar,
  drawPracticeGrid,
  filterInventory,
  groupByLesson,
  guideSvg,
  hasStrokes,
  isLearned,
  learnedChars,
  lessons,
  lessonLabel,
  kanjiStudyCards,
  toggleLearned,
  toggleWritten
} from './kanji.js';
import {
  current, dateAt, doneWeek, due, fixed, fmt, items, kanjiProgress, lastWeek, milestones, monthOfWeek,
  pad, phase, planMove, range, rhythm, today, weekEnd, weekItems
} from './model.js';

const $ = s => document.querySelector(s), key = 'objectif-jap-v1';
const empty = () => ({done: {}, moves: {}, notes: {}, known: {}, knownReverse: {},
                      kanjiLearned: {}, kanjiKnown: {}, kanjiKnownReverse: {}});
const esc = v => String(v ?? '').replace(
    /[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', '\'': '&#39;'}[c]));
let state = empty(), storageOK = true;
try {
  state = {...state, ...JSON.parse(localStorage.getItem(key) || '{}')};
} catch {
  storageOK = false;
}
function save() {
  try {
    localStorage.setItem(key, JSON.stringify(state));
    storageOK = true;
    return true;
  } catch {
    storageOK = false;
    toast('Sauvegarde locale impossible. Tu peux exporter ton suivi depuis le carnet de notes.');
    return false;
  }
}
const views = {
  semaine: ['Ma semaine', 'calendar'],
  programme: ['Programme', 'book'],
  jalons: ['Échéances', 'flag'],
  cartes: ['Flashcards', 'cards'],
  kanji: ['Kanji', 'pen'],
  notes: ['Notes', 'notes']
};
let w = Math.min(current, lastWeek(state)), view, tab = 'objectifs', programMonth,
    programMode = 'semaines', deck = 'hiragana', group = 'Base', reverse = false, session = null,
    kanjiQuery = '', kanjiLesson = 'Toutes', practiceChar = '', practiceMode = 'guide',
    traceErase = false, guidePaused = false;
const navLink = id => '<a href="#' + id + '" data-nav="' + id + '">' + icon(views[id][1]) + '<span>' +
    views[id][0] + '</span></a>';
$('#nav').innerHTML = Object.keys(views).map(navLink).join('');
const button = (act, html, cls = 'btn') =>
    '<button type="button" class="' + cls + '" data-act="' + act + '">' + html + '</button>';
const actionIcon = (act, name, label, disabled = false) =>
    '<button type="button" class="iconbtn" data-act="' + act + '" aria-label="' + esc(label) + '" title="' +
    esc(label) + '" ' + (disabled ? 'disabled' : '') + '>' + icon(name) + '</button>';
const heading = (title, desc = '') =>
    '<div class="pagehead"><h1>' + title + '</h1>' + (desc ? '<p>' + desc + '</p>' : '') + '</div>';
function toast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => el.classList.remove('show'), 2400);
}
function weekNav(dates = false) {
  const title = dates ? `<span class="full-date">${range(w)}</span><span class="short-date">${range(w, true, 'short')}</span>` :
                        'Semaine ' + pad(w);
  return '<div class="weeknav">' + actionIcon('prev', 'left', 'Semaine précédente', w === 1) +
      '<span class="weekchoice">' + title + '</span>' +
      actionIcon('next', 'right', 'Semaine suivante', w === lastWeek(state)) +
      (w !== current && current <= lastWeek(state) ? actionIcon('now', 'calendar', 'Revenir à cette semaine') : '') + '</div>';
}

function weekMark(n) {
  const label = `Semaine ${pad(n)} · ${range(n, true, 'short')}${n === current ? ' · En cours' : ''}`;
  return `<button type="button" class="week-mark${n === current ? ' today' : ''}" data-act="week:${n}"
      aria-label="${label}" tabindex="${n === w ? 0 : -1}" ${n === w ? 'aria-current="true"' : ''}></button>`;
}

function timeline() {
  const periods = [], last = lastWeek(state);
  for (let n = 1; n <= last; n++) {
    if (phase(n) !== periods.at(-1)?.name) periods.push({name: phase(n), start: n});
    periods.at(-1).end = n;
  }
  return `<nav class="timeline" aria-label="Choisir la semaine">${periods.map(({name, start, end}) => {
    const active = w >= start && w <= end, count = end - start + 1;
    const span = 'S' + pad(start) + (count > 1 ? '–' + pad(end) : '');
    const action = count === 1 ? 'week:' + start : 'period:' + start;
    const shortName = name.replace('Semestre', 'Sem.').replace('Prolongation', 'Suite');
    const position = active ? `--position:${(w - start + .5) / count * 100}%` : '';
    // Long extensions remain selectable by month without crowding the track.
    const marks = count <= 26 ? Array.from({length: count}, (_, i) => weekMark(start + i)).join('') : '';
    return `<div class="period${active ? ' active' : ''}" style="flex-grow:${Math.min(count, 26)};${position}">
      <button type="button" class="period-name" data-act="${action}" aria-description="${name} · ${span}"
          ${count > 1 ? 'aria-haspopup="dialog"' : ''} ${active ? 'aria-current="true"' : ''}>
        <span>${name}</span><span class="short-name">${shortName}</span> <small>${span}</small>
      </button>
      <div class="week-track">${marks}</div>
    </div>`;
  }).join(icon('right', 14))}</nav>`;
}

function choosePeriod(start) {
  const name = phase(start), last = lastWeek(state);
  let choices = '', month;
  for (let n = start; n <= last && phase(n) === name; n++) {
    const from = dateAt(n), to = weekEnd(n);
    if (month !== from.getUTCMonth()) {
      month = from.getUTCMonth();
      choices += `<h3>${fmt(from, {month: 'long', year: 'numeric'})}</h3>`;
    }
    const end = month === to.getUTCMonth() ? to.getUTCDate() : fmt(to, {day: 'numeric', month: 'short'});
    choices += `<button type="button" data-act="week:${n}" ${n === w ? 'aria-current="true"' : ''}
        aria-description="Semaine ${pad(n)} · ${range(n)}">
      S${pad(n)} <small>${from.getUTCDate()}–${end}</small></button>`;
  }
  modal(name, `<div class="week-grid">${choices}</div>`);
  ($('.week-grid [aria-current]') || $('.week-grid button')).focus();
}

function focusWeek() {
  const mark = $('.week-mark[aria-current]');
  (mark?.offsetWidth ? mark : $('.period.active .period-name')).focus({preventScroll: true});
}
function changeWeek(n) {
  w = Math.min(Math.max(1, n), lastWeek(state));
  if (view === 'semaine' || view === 'notes') history.replaceState(null, '', '#' + view + '/' + w);
  render();
}
function openWeek(n) {
  w = n;
  tab = 'objectifs';
  location.hash = 'semaine/' + n;
  if (view === 'semaine') render();
}
function modal(title, body) {
  const d = $('#dialog');
  d.innerHTML = '<header><h2 id="modal-title">' + title + '</h2>' + actionIcon('close', 'close', 'Fermer') +
      '</header>' + body;
  d.setAttribute('aria-labelledby', 'modal-title');
  if (!d.open) d.showModal();
}
function rows(list) {
  if (!list.length) return '<p class="empty">Aucun objectif prévu cette semaine.</p>';
  return list
      .map(t => {
        const checked = !!state.done[t.id], moved = due(state, t) !== t.w;
        return '<div class="task ' + (checked ? 'done' : '') + '"><label><input type="checkbox" data-task="' +
            t.id + '" ' + (checked ? 'checked' : '') + '><span class="box">' + icon('check', 14) +
            '</span><span class="taskcopy"><strong>' + esc(t.label) + '</strong><span>' +
            esc(t.text) + '</span>' +
            (moved ? '<small>Reporté depuis S' + pad(t.w) + '</small>' : '') + '</span></label>' +
            (t.id !== fixed && !checked ? actionIcon('move:' + t.id, 'move', 'Reporter cet objectif') : '') +
            '</div>';
      })
      .join('');
}
function rhythmPanel() {
  return '<p class="brief">Semaine type de 5 h 55, dont 10 min de révision par jour.</p>' +
      rhythm
          .map(
              ([d, a, m]) => '<div class="rhythm"><b>' + d + '</b><span>' + a + '</span><strong>' + (m + 10) +
                  ' min</strong></div>')
          .join('') +
      '<p class="footnote">En semaine chargée, le programme prévoit un minimum de 15 min par jour ou du repos selon la fatigue.</p>';
}
function objectives(list, n) {
  const practice = list.filter(t => t.k >= 4);
  if (!practice.length) return rows(list);
  const study = list.filter(t => t.k < 3);
  const test = list.filter(t => t.k === 3);
  return (study.length ? rows(study) : '') +
      `<details class="practice-list" id="practice-${n}"><summary>Travaux dirigés
        <span>${completed(practice)} / ${practice.length}</span>${icon('down')}</summary>
        ${rows(practice)}</details>` + (test.length ? rows(test) : '');
}
const completed = list => list.filter(t => state.done[t.id]).length;
function topic(n, list) {
  if (!list.length) return 'Semaine disponible';
  if (list.some(t => t.w === n)) return topics[n - 1];
  return list.every(t => t.w === list[0].w) ? topics[list[0].w - 1] : 'Objectifs reportés';
}
function progress(count, total, label) {
  return `<div class="progress"><span>${count} / ${total}${label}</span>
    <progress aria-label="${label || 'Objectifs validés'}" value="${count}" max="${total || 1}"></progress></div>`;
}
function examCard(e) {
  return `<a class="sidecard" href="#jalons">
    <div class="cardlabel">${icon('flag')} Prochaine échéance ${icon('arrow')}</div>
    ${e ? `<div class="eventsummary">
      <div class="dateblock"><b>${fmt(e.date, {day: '2-digit'})}</b>
      <span>${fmt(e.date, {month: 'short'}).replace('.', '')}</span></div>
      <div><h2>${e.title}</h2><p>${e.exact ? 'Dimanche à 10 h' : range(e.w, false)}</p></div>
    </div>` : '<p>Aucune échéance à venir.</p>'}
  </a>`;
}
function dashboard() {
  const list = weekItems(state, w);
  const event = milestones(state).find(e => !e.done && e.end >= today);
  return `${timeline()}
    <section class="hero">
      <div class="hero-content">
        <div class="eyebrow">${phase(w)} <span></span> Semaine ${pad(w)}</div>
        <h1>${esc(topic(w, list))}</h1>
        ${weekNav(true)}
      </div>
    </section>
    <div class="dashgrid">
      <section class="work">
        <header class="panelhead">
          <div class="tabs">${['objectifs', 'rythme', 'note'].map((t, i) =>
              button('tab:' + t, ['Objectifs', 'Planning', 'Notes'][i], tab === t ? 'active' : '')).join('')}</div>
          ${tab === 'objectifs' ? progress(completed(list), list.length, '') : ''}
        </header>
        <div class="tabbody">${tab === 'objectifs' ? objectives(list, w) : tab === 'rythme' ? rhythmPanel() : noteBox()}</div>
      </section>
      <aside class="asidecards">
        ${examCard(event)}
        <article class="flashpromo">
          <div class="cardart" aria-hidden="true" lang="ja"><i>ア</i><b>あ</b></div>
          <h2>Flashcards</h2><p>Hiragana, katakana et kanji appris</p>
          <a class="btn primary" href="#cartes">Réviser les kana ${icon('arrow', 16)}</a>
        </article>
      </aside>
    </div>`;
}

// The first target covers the full introductory period, including the two November weeks.
const monthOf = monthOfWeek;
const monthName = i => i === 0 ? 'Nov. – déc. 2026' : i === months.length ? 'Prolongation' :
    fmt(new Date(Date.UTC(2027, i - 1)), {month: 'long', year: 'numeric'}).replace(/^./, c => c.toUpperCase());
const goals = [
  'Lire les kana et se présenter', 'Échanger au quotidien', 'Décrire et raconter',
  'Donner des consignes', 'Exprimer une opinion', 'Parler de voyages',
  'Consolider le niveau N5', 'Parler de ses projets', 'Interagir au quotidien',
  'Adapter son registre', 'Communiquer au travail', 'Préparer le niveau N4',
  'Faire le bilan de l’année', 'Reprendre les objectifs reportés'
];
function showWeek(n) {
  const list = weekItems(state, n);
  return `<details id="week-${n}" ${n === current ? 'class="current"' : ''}>
    <summary><span class="weeknumber">S${pad(n)}</span>
      <span>${esc(topic(n, list))}<small>${range(n, false)}${n === current ? ' · En cours' : ''}${n === 32 ? ' · Transition' : ''}</small></span>
      <em>${completed(list)}/${list.length}</em></summary>
    <div class="detailbody">${objectives(list, n)}
      ${button('openweek:' + n, 'Ouvrir la semaine ' + icon('arrow', 16), 'textlink')}
    </div></details>`;
}
function programme() {
  const annual = weeks.filter((_, i) => doneWeek(state, i + 1)).length;
  const periods = Array.from({length: monthOf(lastWeek(state)) + 1}, (_, i) => i);
  const index = Math.min(programMonth, periods.length - 1);
  const target = months[index];
  const stage = target?.[1].replace(/^L(\d+)–L(\d+)/, 'Leçons $1 à $2').replace(/^L12 /, 'Leçon 12 ');
  const numbers = Array.from({length: lastWeek(state)}, (_, i) => i + 1).filter(n => monthOf(n) === index);
  const groups = {0: 'Pré-rentrée', 1: 'Semestre 1 · Genki I', 7: 'Semestre 2 · Genki II', 13: 'Après le bilan'};
  return `<div class="toolrow">
      ${heading('Programme', '58 semaines pour viser le niveau N4.')}
      ${progress(annual, weeks.length, ' semaines validées')}
    </div>
    <div class="toolrow">
      <div class="tabs">${button('pm:semaines', 'Par mois', programMode === 'semaines' ? 'active' : '')}
        ${button('pm:mensuel', 'Vue annuelle', programMode === 'mensuel' ? 'active' : '')}</div>
      <a class="textlink" href="reference.html">${icon('book')} Référentiel complet</a>
    </div>
    ${programMode === 'mensuel' ? annualTargets() : `
    <div class="program">
      <nav class="months" aria-label="Mois du programme">
        ${periods.map(i => (groups[i] ? `<h2>${groups[i]}</h2>` : '') +
            button('month:' + i, monthName(i), i === index ? 'active' : '')).join('')}
      </nav>
      <select id="month" aria-label="Mois du programme">${periods.map(i =>
          `<option value="${i}" ${i === index ? 'selected' : ''}>${monthName(i)}</option>`).join('')}</select>
      <section>
        <div class="eyebrow">${phase(numbers[0])}${index && stage ? ' · ' + esc(stage) : ''}</div>
        <h2>${goals[index]}</h2>
        ${target ? `<p>Fin du mois · ${target[2]} kanji · ${index ? target[3] + ' mots' : 'Bilan de vocabulaire'} · Rédaction de ${target[4]} caractères</p>` : ''}
        <div class="weeks">${numbers.map(showWeek).join('')}</div>
      </section>
    </div>`}`;
}
function annualTargets() {
  return `<p class="brief">Les cibles de kanji et de vocabulaire se cumulent. La rédaction indique la longueur d’un texte en caractères.</p>
    <div class="targets table-wrap"><table><thead><tr><th>Période</th><th>Étape</th><th>Kanji</th><th>Mots</th><th>Rédaction</th></tr></thead>
    <tbody>${months.map((row, i) => `<tr><th scope="row">${button('month:' + i, monthName(i), 'textlink')}</th>
      ${row.slice(1).map((c, j) => `<td data-label="${['Étape', 'Kanji', 'Mots', 'Rédaction'][j]}">${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}
function eventsPage() {
  return heading('Échéances', 'Les examens, entraînements et bilans de ton parcours.') +
      '<section class="panel eventlist">' +
      milestones(state)
          .map(
              e => '<article><div class="dateblock"><b>' + fmt(e.date, {day: '2-digit'}) + '</b><span>' +
                  fmt(e.date, {month: 'short'}).replace('.', '') +
                  '</span></div><div class="eventinfo"><small>' + e.type + ' · S' + pad(e.w) +
                  (e.done ? ' · Validé' : '') + '</small><h2>' + e.title + '</h2><p>' +
                  (e.exact ? '13 décembre 2026 à 10 h · Rendez-vous fixe' :
                             range(e.w) + ' · Fenêtre proposée') +
                  '</p><p>' + e.info + '</p></div>' + button('openweek:' + e.w, 'Voir la semaine') +
                  '</article>')
          .join('') +
      '</section><p><a class="textlink" href="reference.html#section-7">Consulter les épreuves, critères et barèmes ' +
      icon('right', 15) + '</a></p>';
}
function noteBox() {
  return '<label class="notelabel" for="notetext">Note de la semaine ' + pad(w) +
      '</label><textarea id="notetext" placeholder="Notions travaillées, difficultés, points à revoir…">' +
      esc(state.notes[w] || '') + '</textarea><div class="noterow"><small id="savestatus">' +
      (storageOK ? 'Enregistrement automatique sur cet appareil' : 'Stockage indisponible') + '</small>' +
      button('template', 'Insérer la trame du journal', 'textlink') + '</div>';
}
function noteLinks() {
  const existing = Object.keys(state.notes).filter(n => state.notes[n]?.trim()).sort((a, b) => b - a);
  return (
      existing.length ? existing
                            .map(
                                n => '<button class="notepreview" data-act="readnote:' + n + '"><b>S' +
                                    pad(n) + '</b><span>' + esc(state.notes[n].slice(0, 110)) + '</span>' +
                                    icon('right') + '</button>')
                            .join('') :
                        '<p>Les semaines annotées apparaîtront ici.</p>');
}
function notesPage() {
  return heading('Carnet de notes', 'Garde une trace de tes séances, de tes progrès et de tes corrections.') +
      '<section class="panel notebook"><div class="toolrow"><h2>Journal hebdomadaire</h2>' + weekNav() +
      '</div>' + timeline() + noteBox() + '</section>' +
      '<section class="panel notebook"><h2>Mes notes</h2>' +
      '<div id="notelist">' + noteLinks() + '</div>' +
      '</section><section class="panel notebook"><h2>Sauvegarde du suivi</h2><p>Les notes, cases cochées, reports et résultats des flashcards sont enregistrés automatiquement dans ce navigateur, même hors connexion. Pour les transférer sur un autre appareil, exporte puis importe un fichier de sauvegarde.</p>' +
      (storageOK ? '' : '<p role="status">Le stockage local est indisponible. Exporte ton suivi avant de fermer l’application.</p>') +
      '<div class="toolrow">' +
      button('export', 'Exporter le suivi') +
      '<label class="btn file">Importer une sauvegarde<input id="restore" type="file" accept=".json,application/json"></label></div></section>';
}
function kanjiRow(k) {
  const e = state.kanjiLearned[k.char], learned = !!e;
  return `<div class="kanjirow${learned ? ' learned' : ''}">
    <button type="button" class="kanjistatus" data-act="kanji:toggle:${k.char}" aria-pressed="${learned}"
        aria-label="${learned ? 'Marquer « ' + k.char + ' » comme non appris' : 'Marquer « ' + k.char + ' » comme appris'}">${learned ? icon('check', 14) : ''}</button>
    <b class="kanjiglyph" lang="ja">${k.char}</b>
    <span class="kanjimeta"><span>${esc(k.reads.join('、'))}${k.meaning ? ' · ' + esc(k.meaning) : ''}</span>
    <small>${k.word ? esc(k.word) + ' · ' : ''}S${pad(k.week)}${learned ? ' · appris le ' + e.date : ''}</small></span>
    ${learned ? button('kanji:written:' + k.char, e.written ? 'Écrit ✓' : 'Maîtrise écrite', 'textlink') : ''}
  </div>`;
}
function kanjiList() {
  const groups = groupByLesson(filterInventory(kanjiQuery, kanjiLesson));
  if (!groups.length) return '<p class="empty">Aucun kanji ne correspond à ce filtre.</p>';
  return groups.map(({lesson, entries}) => {
    const done = entries.filter(k => isLearned(state, k.char)).length;
    return `<details class="kanjigroup" id="kg-${lesson}">
      <summary><span>${lessonLabel(lesson)}</span><em>${done}/${entries.length}</em></summary>
      <div class="kanjigrid">${entries.map(kanjiRow).join('')}</div></details>`;
  }).join('');
}
function practicePanel() {
  const learned = learnedChars(state);
  if (!learned.length)
    return '<section class="panel kanjipanel"><h2>Pratique du tracé</h2><p>Aucun kanji appris pour l’instant : marque des kanji dans le registre pour pratiquer leur tracé et leur ordre des traits.</p></section>';
  if (!practiceChar || !isLearned(state, practiceChar)) practiceChar = learned[0];
  const has = hasStrokes(practiceChar);
  return `<section class="panel kanjipanel practicezone">
    <div class="panelhead"><h2>Pratique du tracé</h2>
      <label class="filter">Kanji appris <select id="kanjipract">${learned.map(c =>
          `<option value="${c}"${c === practiceChar ? ' selected' : ''}>${c}${byRead(c)}</option>`).join('')}</select></label>
    </div>
    <div class="tabs practice-tabs">${button('kanji:mode:guide', 'Guide des traits', practiceMode === 'guide' ? 'active' : '')}
      ${button('kanji:mode:trace', 'Tracé libre', practiceMode === 'trace' ? 'active' : '')}</div>
    ${practiceMode === 'guide' ? `
      <div id="guidebox">${guideSvg(practiceChar)}</div>
      ${has ? `<p class="brief">Ordre des traits japonais — un contour par trait, dans l’ordre d’écriture.</p>
      <div class="actions">${button('kanji:guide:pause', guidePaused ? 'Lecture' : 'Pause')}${button('kanji:guide:replay', 'Rejouer')}</div>`
           : '<p class="brief">Pas de données de traits pour ce caractère : le damier vide reste disponible en « Tracé libre ».</p>'}`
    : `<canvas id="kanjitrace" width="512" height="512" aria-label="Damier de pratique pour ${practiceChar}"></canvas>
      <div class="actions">${button('kanji:trace:eraser', traceErase ? 'Gomme ✓' : 'Gomme')}${button('kanji:trace:clear', 'Tout effacer')}</div>
      <p class="brief">Dessine ${'<b lang="ja">' + practiceChar + '</b>'} au doigt ou à la souris ; le damier se réinitialise au changement de kanji.</p>`}
  </section>`;
}
const byRead = c => {
  const k = byChar.get(c);
  return k && k.reads.length ? ' · ' + k.reads.join('、') : '';
};
function kanjiPage() {
  const done = learnedChars(state).length;
  return heading('Kanji', 'Marque les kanji que tu apprends, confirme la maîtrise à l’écrit, puis pratique le tracé et révise en flashcards.') +
      '<section class="panel kanjipanel">' + progress(done, kanji.length, ' kanji appris') +
      '<div class="toolrow"><label class="filter">Filtrer<input id="kanjiquery" type="search" placeholder="Caractère, lecture, sens…" value="' + esc(kanjiQuery) + '"></label>' +
      '<label class="filter">Leçon<select id="kanjilesson">' +
      ['Toutes', ...lessons].map(l => '<option value="' + l + '"' + (l === kanjiLesson ? ' selected' : '') +
          '>' + (l === 'Toutes' ? 'Toutes' : lessonLabel(l)) + '</option>').join('') +
      '</select></label></div>' +
      '<div id="kanjilist">' + kanjiList() + '</div></section>' + targetsPanel() + practicePanel();
}
function targetsPanel() {
  const rows = kanjiProgress(state);
  return `<details class="kanjigroup"><summary><span>Cibles mensuelles de kanji</span><em>cumulées</em></summary>
    <div class="kanjitargets">${rows.map(r => `<div class="kanjitargetrow"><span>${r.label}</span>
      <progress aria-label="Kanji appris en ${r.label}" value="${Math.min(r.learned, r.target)}" max="${r.target || 1}"></progress>
      <small>${r.learned} / ${r.target}</small></div>`).join('')}</div></details>`;
}
function cardsPage() {
  const kanjiDeck = deck === 'kanji',
        learned = kanjiDeck ? learnedChars(state) : null,
        opts = kanjiDeck ? ['Toutes', ...lessons] : ['Base', 'Variantes', 'Combinaisons', 'Toutes'],
        full = kanjiDeck ? kanjiStudyCards(learned, group, reverse) : studyCards(deck, group, reverse);
  const progress = kanjiDeck ? (reverse ? state.kanjiKnownReverse : state.kanjiKnown)
                             : (reverse ? state.knownReverse : state.known);
  const known = full.filter(c => progress[c.char]).length,
        name = deck === 'hiragana' ? 'Hiragana' : deck === 'katakana' ? 'Katakana' : 'Kanji (appris)';
  const resultLabel = reverse ? ' cartes retrouvées' : ' cartes reconnues';
  if (session) {
    const c = session.cards[session.index];
    if (!c)
      return heading('Flashcards') +
          '<section class="panel practice"><div class="cardlabel">Bilan de révision</div><h2>Série terminée</h2><p>' +
          session.correct + ' / ' + session.cards.length + resultLabel + '.</p><div class="actions">' +
          (session.missed.length ?
               button('retry', 'Reprendre les cartes à revoir', 'btn primary') :
               '') +
          button('end', 'Choisir une série') + '</div></section>';
    const prompt = reverse ? '<strong class="romaji">' + c.r + '</strong>' :
                             '<strong lang="ja">' + c.char + '</strong>';
    const answer = reverse ? '<b lang="ja">' + c.char + '</b>' : '<b>' + c.r + '</b>';
    const hint = session.deck === 'kanji' ? 'Retrouve les lectures et le sens.'
        : c.char.includes('・') ? 'Retrouve les deux écritures possibles.' : 'Retrouve le kana de tête.';
    return heading('Flashcards') + '<section class="panel practice"><div class="toolrow"><b>' + name + ' · ' +
        group + '</b>' + button('end', 'Quitter la série', 'textlink') + '</div><small>Carte ' +
        (session.index + 1) + ' sur ' + session.cards.length +
        '</small><div class="kanacard" aria-live="polite">' + prompt +
        (session.flipped ? answer : reverse ? '<small>' + hint + '</small>' : '') +
        '</div><div class="actions">' +
        (session.flipped ?
             button('review', 'À revoir') + button('known', reverse ? 'Retrouvé' : 'Reconnu', 'btn primary') :
             button('flip', reverse ? 'Révéler la réponse' : 'Afficher la lecture', 'btn primary')) +
        '</div></section>';
  }
  return heading('Flashcards', 'Révise la lecture des kana ou retrouve-les de tête à partir du rōmaji.') +
      '<section class="panel practice"><div class="seg">' +
      ['hiragana', 'katakana'].map(d => button('deck:' + d, d === 'hiragana' ? 'Hiragana' : 'Katakana', d === deck ? 'active' : '')).join('') +
      button('deck:kanji', 'Kanji', kanjiDeck ? 'active' : '') +
      '</div><div class="deckglyph" lang="ja">' + (deck === 'hiragana' ? 'あ' : deck === 'katakana' ? 'ア' : '日') + '</div><h2>' + name +
      '</h2>' + (kanjiDeck && !full.length
          ? '<p>Marque d’abord des kanji comme appris dans la vue <a class="textlink" href="#kanji">Kanji</a> : ce paquet ne contient que tes kanji appris.</p>'
          : `<label class="filter centered">${kanjiDeck ? 'Leçon' : 'Jeu de cartes'} <select id="group">` +
            opts.map(o => '<option ' + (o === group ? 'selected' : '') + '>' + o + '</option>').join('') +
            '</select></label><label class="filter centered">Sens de révision <select id="direction">' +
            '<option value="forward"' + (reverse ? '' : ' selected') + '>' + (kanjiDeck ? 'Caractère → lectures' : 'Kana → rōmaji') + '</option>' +
            '<option value="reverse"' + (reverse ? ' selected' : '') + '>' + (kanjiDeck ? 'Lectures → caractère' : 'Rōmaji → kana') + '</option>' +
            '</select></label><p>' + known + ' / ' + full.length + resultLabel + '</p>' +
            button('start', 'Commencer la révision', 'btn primary')) +
      '</section>';
}
function render() {
  const traceKeep = $('#kanjitrace') ? $('#kanjitrace').toDataURL() : null;
  document.title = views[view][0] + ' · Objectif Jap';
  document.querySelectorAll('[data-nav]').forEach(a => {
    if (a.dataset.nav === view)
      a.setAttribute('aria-current', 'page');
    else
      a.removeAttribute('aria-current');
  });
  $('#main').innerHTML =
      ({semaine: dashboard, programme, jalons: eventsPage, cartes: cardsPage, kanji: kanjiPage,
    notes: notesPage})[view]();
  document.querySelectorAll('.tabs button, .seg button, .months button').forEach(el =>
      el.setAttribute('aria-pressed', String(el.classList.contains('active'))));
  if (view === 'kanji' && practiceMode === 'trace') {
    const canvas = $('#kanjitrace');
    if (canvas) {
    drawPracticeGrid(canvas);
    bindTracing(canvas, {erase: () => traceErase});
    }
    if (canvas && traceKeep) {
      const img = new Image();
      img.onload = () => canvas.getContext('2d').drawImage(img, 0, 0);
      img.src = traceKeep;
    }
  }
}
function route() {
  const [page, week] = location.hash.slice(1).split('/');
  view = Object.hasOwn(views, page) ? page : 'semaine';
  if ((view === 'semaine' || view === 'notes') && Number.isInteger(+week) && +week >= 1 &&
      +week <= lastWeek(state))
    w = +week;
  if (view === 'programme') {
    programMode = 'semaines';
    programMonth = monthOf(w);
  }
  render();
  window.scrollTo(0, 0);
}
function refreshTasks() {
  const expanded = [...document.querySelectorAll('details[open]')].map(d => d.id);
  render();
  for (const id of expanded) {
    const details = document.getElementById(id);
    if (details) details.open = true;
  }
}
function report(id) {
  const t = items.find(t => t.id === id), from = due(state, t);
  modal(
      'Reporter un objectif',
      '<p>' + esc(t.text) + '</p><form id="moveform"><label>Nouvelle semaine<select id="target">' +
          Array
              .from(
                  {length: Math.min(52, Math.max(8, lastWeek(state) - from + 2))},
                  (_, i) => {
                    const n = from + i + 1;
                    return '<option value="' + n + '">S' + pad(n) + ' · ' + range(n) + '</option>';
                  })
              .join('') +
          '</select></label><label class="checklabel"><input type="checkbox" id="cascade">Décaler aussi les autres objectifs non validés de cette semaine et des suivantes</label><p id="impact"></p><div class="actions">' +
          button('close', 'Annuler') +
          '<button class="btn primary" type="submit">Confirmer le report</button></div></form>');
  const changes = () => planMove(state, t, +$('#target').value, $('#cascade').checked);
  const preview = () => {
    $('#impact').textContent =
        changes().length + ' objectif(s) à déplacer. Le rendez-vous des kana reste fixé au 13 décembre 2026.';
  };
  $('#target').onchange = preview;
  $('#cascade').onchange = preview;
  preview();
  $('#moveform').onsubmit = e => {
    e.preventDefault();
    const n = +$('#target').value;
    Object.assign(state.moves, Object.fromEntries(changes()));
    const saved = save();
    $('#dialog').close();
    refreshTasks();
    if (saved) toast('Report enregistré pour la semaine ' + pad(n));
  };
}
const journal =
    'Temps réel (min) et jours travaillés\n\nLeçon Genki et notions\n\nKanji introduits, reconnus et écrits de mémoire\n\nVocabulaire reconnu et mots actifs testés\n\nÉcoute et lecture · supports et compréhension\n\nOral · tâche, durée et difficultés\n\nÉcrit · sujet, longueur et erreurs\n\nAnalyse et traduction\n\nMini-test /20 et éléments à revoir\n\nStatut et décision pour la semaine suivante\n';
function newSession(cards, deckName) {
  session = {deck: deckName, cards: shuffle(cards), index: 0, correct: 0, flipped: false, missed: []};
}
document.addEventListener('keydown', e => {
  if (!e.target.closest('.timeline') || e.altKey || e.ctrlKey || e.metaKey) return;
  const target = {ArrowLeft: w - 1, ArrowRight: w + 1, Home: 1, End: lastWeek(state)}[e.key];
  if (target === undefined) return;
  e.preventDefault();
  changeWeek(target);
  focusWeek();
});
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const [act, ...rest] = el.dataset.act.split(':'), arg = rest.join(':');
  if (act === 'close') {
    $('#dialog').close();
    return;
  }
  if (act === 'period') {
    choosePeriod(+arg);
    return;
  }
  if (act === 'week' || act === 'now') {
    $('#dialog').close();
    changeWeek(act === 'now' ? current : +arg);
    focusWeek();
    return;
  }
  if (act === 'prev' || act === 'next') {
    changeWeek(w + (act === 'prev' ? -1 : 1));
    document.querySelector('[data-act="' + act + '"]').focus({preventScroll: true});
    return;
  }
  if (act === 'openweek') {
    openWeek(+arg);
    return;
  }
  if (act === 'move') {
    report(arg);
    return;
  }
  if (act === 'readnote') {
    changeWeek(+arg);
    window.scrollTo({top: 0});
    return;
  }
  if (act === 'kanji') {
    const [sub, char] = arg.split(':');
    if (sub === 'toggle') {
      const added = toggleLearned(state, char, current);
      const saved = save();
      refreshTasks();
      document.querySelector('[data-act="kanji:toggle:' + char + '"]')?.focus({preventScroll: true});
      if (saved && added) toast('「' + char + '」 appris — S' + pad(current));
    } else if (sub === 'written') {
      const written = toggleWritten(state, char);
      save();
      refreshTasks();
      document.querySelector('[data-act="kanji:written:' + char + '"]')?.focus({preventScroll: true});
      if (written) toast('Maîtrise à l’écrit confirmée pour 「' + char + '」');
    } else if (sub === 'mode') {
      practiceMode = char;
      guidePaused = false;
      render();
    } else if (sub === 'guide') {
      if (char === 'pause') {
        guidePaused = !guidePaused;
        document.querySelector('.guide')?.classList.toggle('paused', guidePaused);
        el.textContent = guidePaused ? 'Lecture' : 'Pause';
      } else if (char === 'replay') {
        guidePaused = false;
        $('#guidebox').innerHTML = guideSvg(practiceChar);
      }
    } else if (sub === 'trace') {
      if (char === 'clear') {
        drawPracticeGrid($('#kanjitrace'));
      } else if (char === 'eraser') {
        traceErase = !traceErase;
        el.textContent = traceErase ? 'Gomme ✓' : 'Gomme';
        el.classList.toggle('primary', traceErase);
      }
    }
    return;
  }
  if (act === 'export') {
    const a = document.createElement('a'),
          url = URL.createObjectURL(
              new Blob([JSON.stringify({version: 2, ...state}, null, 2)], {type: 'application/json'}));
    a.href = url;
    a.download = 'objectif-jap-suivi.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return;
  }
  if (act === 'applyrestore') {
    state = pendingRestore;
    pendingRestore = null;
    w = Math.min(w, lastWeek(state));
    session = null;
    const saved = save();
    $('#dialog').close();
    if (saved) toast(importOrphans
        ? `Suivi importé — ${importOrphans} kanji appris ne sont plus dans l'inventaire et restent conservés.`
        : 'Suivi importé');
  }
  if (act === 'tab') tab = arg;
  if (act === 'pm') programMode = arg;
  if (act === 'month') {
    if (programMode === 'mensuel') window.scrollTo(0, 0);
    programMonth = +arg;
    programMode = 'semaines';
  }
  if (act === 'template') {
    const v = $('#notetext');
    v.value += (v.value.trim() ? '\n\n' : '') + journal;
    v.dispatchEvent(new Event('input', {bubbles: true}));
    v.focus();
    return;
  }
  if (act === 'deck') {
    if (deck !== arg) group = 'Toutes';
    deck = arg;
  }
  if (act === 'start')
    newSession(deck === 'kanji' ? kanjiStudyCards(learnedChars(state), group, reverse)
                                : studyCards(deck, group, reverse), deck);
  if (act === 'end') session = null;
  if (act === 'retry') newSession(session.missed, session.deck);
  if (act === 'flip') session.flipped = true;
  if (act === 'known' || act === 'review') {
    const c = session.cards[session.index];
    const progress = deck === 'kanji' ? (reverse ? state.kanjiKnownReverse : state.kanjiKnown)
                                      : (reverse ? state.knownReverse : state.known);
    progress[c.char] = act === 'known';
    if (act === 'known')
      session.correct++;
    else
      session.missed.push(c);
    session.index++;
    session.flipped = false;
    save();
  }
  render();
  if (['tab', 'pm', 'month'].includes(act)) {
    document.querySelector('[data-act="' + el.dataset.act + '"]')?.focus({preventScroll: true});
  }
});
let pendingRestore, importOrphans = 0;
function validateBackup(data) {
  // Les états localStorage ne portent pas de champ version : on les traite comme la v2 courante.
  if (data.version !== undefined && data.version !== 1 && data.version !== 2) throw Error();
  const result = empty(), ids = new Set(items.map(t => t.id)),
        chars = new Set(Object.values(decks).flat().map(c => c.char)),
        reverseChars = new Set(Object.keys(decks).flatMap(deck => studyCards(deck, 'Toutes', true).map(c => c.char))),
        inventory = new Set(kanji.map(k => k.char));
  importOrphans = 0;
  for (const field of Object.keys(result)) {
    // Older backups only contain scores for the original direction; v1 lacks kanji fields.
    if ((field === 'knownReverse' || field.startsWith('kanji')) && !Object.hasOwn(data, field)) continue;
    const obj = data[field];
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) throw Error();
    for (const [k, v] of Object.entries(obj)) {
      const task = field === 'moves' ? items.find(t => t.id === k) : null;
      const valid = field === 'done' ? ids.has(k) && typeof v === 'boolean' :
          field === 'moves' ? task && k !== fixed && Number.isInteger(v) && v >= task.w && v <= 10000 :
          field === 'known' ? chars.has(k) && typeof v === 'boolean' :
          field === 'knownReverse' ? reverseChars.has(k) && typeof v === 'boolean' :
          field === 'kanjiLearned' ? !!v && typeof v === 'object' && Number.isInteger(v.w) && v.w >= 1 &&
              typeof v.date === 'string' && typeof v.written === 'boolean' :
          (field === 'kanjiKnown' || field === 'kanjiKnownReverse') ?
              // Les cartes inversées regroupent les caractères de même lecture (« 日・火 »).
              k.split('・').every(c => Object.hasOwn(result.kanjiLearned, c)) && typeof v === 'boolean' :
                              /^[1-9]\d{0,3}$/.test(k) && typeof v === 'string';
      if (!valid) {
        // Sanitisation : on purge silencieusement les résultats flashcards non appris,
        // mais jamais les kanji appris (principe V : pas de perte silencieuse).
        if (field === 'kanjiKnown' || field === 'kanjiKnownReverse') continue;
        throw Error();
      }
      result[field][k] = v;
    }
    if (field === 'kanjiLearned')
      importOrphans = Object.keys(result.kanjiLearned).filter(k => !inventory.has(k)).length;
  }
  return result;
}
document.addEventListener('change', async e => {
  const el = e.target;
  if (el.dataset.task) {
    state.done[el.dataset.task] = el.checked;
    save();
    refreshTasks();
    const input = document.querySelector('[data-task="' + el.dataset.task + '"]');
    input?.focus({preventScroll: true});
    return;
  }
  if (el.id === 'month') {
    programMonth = +el.value;
    render();
    $('#month').focus({preventScroll: true});
  }
  if (el.id === 'group') {
    group = el.value;
    render();
  }
  if (el.id === 'kanjilesson') {
    kanjiLesson = el.value;
    render();
    $('#kanjilesson').focus({preventScroll: true});
  }
  if (el.id === 'kanjipract') {
    practiceChar = el.value;
    guidePaused = false;
    $('#kanjitrace')?.remove();  // le damier se réinitialise au changement de kanji
    render();
  }
  if (el.id === 'direction') {
    reverse = el.value === 'reverse';
    render();
    $('#direction').focus({preventScroll: true});
  }
  if (el.id === 'restore' && el.files[0]) {
    try {
      pendingRestore = validateBackup(JSON.parse(await el.files[0].text()));
      modal(
          'Importer le suivi',
          '<p>Cette sauvegarde remplacera les validations, reports, notes et révisions de cet appareil.</p><div class="actions">' +
              button('close', 'Annuler') + button('applyrestore', 'Importer', 'btn primary') + '</div>');
    } catch {
      toast('Sauvegarde invalide. Le suivi est conservé.');
    }
    el.value = '';
  }
});
document.addEventListener('input', e => {
  if (e.target.id === 'kanjiquery') {
    kanjiQuery = e.target.value;
    $('#kanjilist').innerHTML = kanjiList();
    return;
  }
  if (e.target.id === 'notetext') {
    state.notes[w] = e.target.value;
    const ok = save();
    if ($('#notelist')) $('#notelist').innerHTML = noteLinks();
    $('#savestatus').textContent = ok ? 'Note enregistrée sur cet appareil' : 'Stockage indisponible';
  }
});
$('.skip').onclick = e => {
  e.preventDefault();
  $('#main').focus();
};
window.addEventListener('hashchange', route);
window.addEventListener('storage', e => {
  if (e.key === key && e.newValue) {
    try {
      state = validateBackup(JSON.parse(e.newValue));
      render();
    } catch {
    }
  }
});
route();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
