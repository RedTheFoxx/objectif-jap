import {months, weeks} from './data.js';
import {icon} from './icons.js';
import {decks, shuffle, studyCards} from './kana.js';
import {current, dateAt, doneWeek, due, fixed, fmt, items, lastWeek, milestones, pad, phase, planMove, range, rhythm, taskText, today, weekItems} from './model.js';

const $ = s => document.querySelector(s), key = 'objectif-jap-v1';
const empty = () => ({done: {}, moves: {}, notes: {}, known: {}, knownReverse: {}});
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
  semaine: ['Tableau de bord', 'dashboard'],
  programme: ['Programme', 'book'],
  jalons: ['Échéances', 'flag'],
  cartes: ['Flashcards', 'cards'],
  notes: ['Carnet de notes', 'notes']
};
let w = Math.min(current, lastWeek(state)), view, tab = 'objectifs', programFilter = 'Tous',
    programMode = 'semaines', deck = 'hiragana', group = 'Base', reverse = false, session = null;
const navLink = id => '<a href="#' + id + '" data-nav="' + id + '">' + icon(views[id][1]) + '<span>' +
    views[id][0] + '</span></a>';
$('#nav').innerHTML = '<div class="navlabel">Mon parcours</div>' +
    ['semaine', 'programme', 'jalons'].map(navLink).join('') +
    '<div class="navlabel second">Outils d’étude</div>' + ['cartes', 'notes'].map(navLink).join('');
$('#menu').innerHTML = icon('menu');
$('#today').innerHTML =
    icon('calendar', 16) + fmt(today, {weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'});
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
function selector() {
  return '<div class="weeknav">' + actionIcon('prev', 'left', 'Semaine précédente', w === 1) +
      '<select id="weekpick" aria-label="Choisir la semaine">' +
      Array
          .from(
              {length: lastWeek(state)},
              (_, i) => '<option value="' + (i + 1) + '" ' + (i + 1 === w ? 'selected' : '') + '>Semaine ' +
                  pad(i + 1) + '</option>')
          .join('') +
      '</select>' + actionIcon('next', 'right', 'Semaine suivante', w === lastWeek(state)) + '</div>';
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
            esc(taskText(state, t)) + '</span>' +
            (moved ? '<small>Reporté depuis S' + pad(t.w) + '</small>' : '') + '</span></label>' +
            (t.id !== fixed && !checked ? actionIcon('move:' + t.id, 'move', 'Reporter cet objectif') : '') +
            '</div>';
      })
      .join('');
}
function rhythmPanel() {
  return '<p class="brief">Semaine type · 10 min de révision quotidienne incluses.</p>' +
      rhythm
          .map(
              ([d, a, m]) => '<div class="rhythm"><b>' + d + '</b><span>' + a + '</span><strong>' + (m + 10) +
                  ' min</strong></div>')
          .join('') +
      '<p class="footnote">En semaine chargée, le programme prévoit un minimum de 15 min par jour ou du repos selon la fatigue.</p>';
}
function examCard(e) {
  if (!e)
    return '<article class="panel sidecard"><h2>Échéances</h2><p>Aucune prochaine échéance.</p></article>';
  return '<article class="panel sidecard"><div class="cardlabel">' + icon('flag', 17) +
      ' Prochaine échéance</div><div class="eventsummary"><div class="dateblock"><b>' +
      fmt(e.date, {day: '2-digit'}) + '</b><span>' + fmt(e.date, {month: 'short'}).replace('.', '') +
      '</span></div><div><h3>' + e.title + '</h3><p>' + (e.exact ? 'Dimanche à 10 h' : range(e.w, false)) +
      '</p></div></div><a class="textlink" href="#jalons">Voir les échéances ' + icon('right', 15) +
      '</a></article>';
}
function dashboard() {
  const list = weekItems(state, w), count = list.filter(t => state.done[t.id]).length,
        annual = weeks.filter((_, i) => doneWeek(state, i + 1)).length;
  const event = milestones(state).find(e => !e.done && e.end >= today);
  return '<div class="sectionheading"><h1>Tableau de bord</h1>' + selector() +
      '</div><section class="hero"><div class="hero-content"><div class="pill">' + phase(w) + '</div><h2>Semaine ' +
      pad(w) + '</h2><p>' + icon('calendar') + range(w) + '</p></div></section>' +
      '<div class="metrics"><article><div class="metriclabel">' + icon('goal') +
      'Objectifs validés</div><div class="value">' + count + ' <small>/ ' + list.length +
      '</small></div><div class="meter"><i style="width:' + (list.length ? count / list.length * 100 : 0) +
      '%"></i></div></article><article><div class="metriclabel">' + icon('clock') +
      'Rythme de référence</div><div class="value">5<span> h </span>55</div><small>par semaine type</small></article><article><div class="metriclabel">' +
      icon('graph') + 'Parcours annuel</div><div class="value">' + annual +
      ' <small>/ 58</small></div><small>semaines validées</small></article></div>' +
      '<div class="dashgrid"><section class="panel work"><header class="panelhead"><h2>Ma feuille de route</h2><span class="weekbadge">S' +
      pad(w) + '</span></header><div class="tabs">' +
      ['objectifs', 'rythme', 'note']
          .map((t, i) => button('tab:' + t, ['Objectifs', 'Rythme', 'Note'][i], tab === t ? 'active' : ''))
          .join('') +
      '</div><div class="tabbody">' +
      (tab === 'objectifs'  ? rows(list) :
           tab === 'rythme' ? rhythmPanel() :
                              noteBox()) +
      '</div></section><div class="asidecards">' + examCard(event) +
      '<article class="flashpromo"><div class="cardlabel">' + icon('cards', 17) +
      ' Révision</div><div class="cardart" aria-hidden="true"><i>ア</i><b>あ</b></div><h2>Flashcards kana</h2><p>Hiragana & katakana</p><a class="btn primary" href="#cartes">Réviser les kana ' +
      icon('right', 15) + '</a></article></div></div>';
}
function programme() {
  const options = ['Tous', 'Pré-rentrée', 'Semestre 1', 'Transition', 'Semestre 2', 'Prolongation'];
  return heading('Programme', 'De la pré-rentrée au bilan annuel, retrouve les objectifs de chaque étape.') +
      '<div class="toolrow"><div class="seg">' +
      button('pm:semaines', 'Semaines', programMode === 'semaines' ? 'active' : '') +
      button('pm:mensuel', 'Cibles mensuelles', programMode === 'mensuel' ? 'active' : '') +
      '</div><a class="btn" href="reference.html">' + icon('book') + ' Référentiel complet</a></div>' +
      (programMode === 'mensuel' ?
           '<section class="panel table-wrap"><table><thead><tr><th>Mois</th><th>Étape</th><th>Kanji</th><th>Mots</th><th>Rédaction (car.)</th></tr></thead><tbody>' +
               months.map(row => '<tr>' + row.map(c => '<td>' + esc(c) + '</td>').join('') + '</tr>')
                   .join('') +
               '</tbody></table></section>' :
           '<label class="filter">' + icon('filter') + ' Période <select id="phase">' +
               options.filter(p => p !== 'Prolongation' || lastWeek(state) > 58)
                   .map(p => '<option ' + (p === programFilter ? 'selected' : '') + '>' + p + '</option>')
                   .join('') +
               '</select></label><div class="panel weeks">' +
               Array.from({length: lastWeek(state)}, (_, i) => i + 1)
                   .filter(n => programFilter === 'Tous' || phase(n) === programFilter)
                   .map(n => {
                     const list = weekItems(state, n), c = list.filter(t => state.done[t.id]).length;
                     return '<details><summary><span class="weeknumber">S' + pad(n) + '</span><span><b>' +
                         esc(list.length ? taskText(state, list[0]) : 'Semaine disponible') + '</b><small>' +
                         range(n) + ' · ' + phase(n) + '</small></span><em>' + c + '/' + list.length +
                         '</em></summary><div class="detailbody">' + rows(list) +
                         '<button class="btn" data-act="openweek:' + n +
                         '">Ouvrir cette semaine</button></div></details>';
                   })
                   .join('') +
               '</div>');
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
      '<section class="panel notebook"><div class="toolrow"><h2>Journal hebdomadaire</h2>' + selector() +
      '</div>' + noteBox() + '</section>' +
      '<section class="panel notebook"><h2>Mes notes</h2>' +
      '<div id="notelist">' + noteLinks() + '</div>' +
      '</section><section class="panel notebook"><h2>Sauvegarde du suivi</h2><p>Les notes, cases cochées, reports et résultats des flashcards sont enregistrés automatiquement dans ce navigateur, même hors connexion. Pour les transférer sur un autre appareil, exporte puis importe un fichier de sauvegarde.</p>' +
      (storageOK ? '' : '<p role="status">Le stockage local est indisponible. Exporte ton suivi avant de fermer l’application.</p>') +
      '<div class="toolrow">' +
      button('export', 'Exporter le suivi') +
      '<label class="btn file">Importer une sauvegarde<input id="restore" type="file" accept=".json,application/json"></label></div></section>';
}
function cardsPage() {
  const opts = ['Base', 'Variantes', 'Combinaisons', 'Toutes'],
        full = studyCards(deck, group, reverse);
  const progress = reverse ? state.knownReverse : state.known;
  const known = full.filter(c => progress[c.char]).length,
        name = deck === 'hiragana' ? 'Hiragana' : 'Katakana';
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
    const hint = c.char.includes('・') ? 'Retrouve les deux écritures possibles.' : 'Retrouve le kana de tête.';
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
      [
        'hiragana', 'katakana'
      ].map(d => button('deck:' + d, d === 'hiragana' ? 'Hiragana' : 'Katakana', d === deck ? 'active' : ''))
          .join('') +
      '</div><div class="deckglyph" lang="ja">' + (deck === 'hiragana' ? 'あ' : 'ア') + '</div><h2>' + name +
      '</h2><label class="filter centered">Jeu de cartes <select id="group">' +
      opts.map(o => '<option ' + (o === group ? 'selected' : '') + '>' + o + '</option>').join('') +
      '</select></label><label class="filter centered">Sens de révision <select id="direction">' +
      '<option value="forward"' + (reverse ? '' : ' selected') + '>Kana → rōmaji</option>' +
      '<option value="reverse"' + (reverse ? ' selected' : '') + '>Rōmaji → kana</option>' +
      '</select></label><p>' + known + ' / ' + full.length + resultLabel + '</p>' +
      button('start', 'Commencer la révision', 'btn primary') + '</section>';
}
function render() {
  $('#crumb').textContent = views[view][0];
  document.title = views[view][0] + ' · Objectif Jap';
  document.querySelectorAll('[data-nav]').forEach(a => {
    if (a.dataset.nav === view)
      a.setAttribute('aria-current', 'page');
    else
      a.removeAttribute('aria-current');
  });
  $('#main').innerHTML =
      ({semaine: dashboard, programme, jalons: eventsPage, cartes: cardsPage, notes: notesPage})[view]();
}
function closeMenu() {
  document.body.classList.remove('menuopen');
  $('#menu').setAttribute('aria-expanded', 'false');
}
function route() {
  const [page, week] = location.hash.slice(1).split('/');
  view = Object.hasOwn(views, page) ? page : 'semaine';
  if ((view === 'semaine' || view === 'notes') && Number.isInteger(+week) && +week >= 1 &&
      +week <= lastWeek(state))
    w = +week;
  closeMenu();
  render();
  window.scrollTo(0, 0);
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
    render();
    if (saved) toast('Report enregistré pour la semaine ' + pad(n));
  };
}
const journal =
    'Temps réel (min) et jours travaillés\n\nLeçon Genki et notions\n\nKanji introduits, reconnus et écrits de mémoire\n\nVocabulaire reconnu et mots actifs testés\n\nÉcoute et lecture · supports et compréhension\n\nOral · tâche, durée et difficultés\n\nÉcrit · sujet, longueur et erreurs\n\nAnalyse et traduction\n\nMini-test /20 et éléments à revoir\n\nStatut et décision pour la semaine suivante\n';
function newSession(cards) {
  session = {cards: shuffle(cards), index: 0, correct: 0, flipped: false, missed: []};
}
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const [act, arg] = el.dataset.act.split(':');
  if (act === 'close') {
    $('#dialog').close();
    return;
  }
  if (act === 'prev' || act === 'next') {
    changeWeek(w + (act === 'prev' ? -1 : 1));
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
  if (act === 'export') {
    const a = document.createElement('a'),
          url = URL.createObjectURL(
              new Blob([JSON.stringify({version: 1, ...state}, null, 2)], {type: 'application/json'}));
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
    if (saved) toast('Suivi importé');
  }
  if (act === 'tab') tab = arg;
  if (act === 'pm') programMode = arg;
  if (act === 'template') {
    const v = $('#notetext');
    v.value += (v.value.trim() ? '\n\n' : '') + journal;
    v.dispatchEvent(new Event('input', {bubbles: true}));
    v.focus();
    return;
  }
  if (act === 'deck') deck = arg;
  if (act === 'start') newSession(studyCards(deck, group, reverse));
  if (act === 'end') session = null;
  if (act === 'retry') newSession(session.missed);
  if (act === 'flip') session.flipped = true;
  if (act === 'known' || act === 'review') {
    const c = session.cards[session.index];
    const progress = reverse ? state.knownReverse : state.known;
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
});
let pendingRestore;
function validateBackup(data) {
  if (data.version !== 1) throw Error();
  const result = empty(), ids = new Set(items.map(t => t.id)),
        chars = new Set(Object.values(decks).flat().map(c => c.char)),
        reverseChars = new Set(Object.keys(decks).flatMap(deck => studyCards(deck, 'Toutes', true).map(c => c.char)));
  for (const field of Object.keys(result)) {
    // Older backups only contain scores for the original direction.
    if (field === 'knownReverse' && !Object.hasOwn(data, field)) continue;
    const obj = data[field];
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) throw Error();
    for (const [k, v] of Object.entries(obj)) {
      const task = field === 'moves' ? items.find(t => t.id === k) : null;
      const valid = field === 'done' ? ids.has(k) && typeof v === 'boolean' :
          field === 'moves' ? task && k !== fixed && Number.isInteger(v) && v >= task.w && v <= 10000 :
          field === 'known' ? chars.has(k) && typeof v === 'boolean' :
          field === 'knownReverse' ? reverseChars.has(k) && typeof v === 'boolean' :
                              /^[1-9]\d{0,3}$/.test(k) && typeof v === 'string';
      if (!valid) throw Error();
      result[field][k] = v;
    }
  }
  return result;
}
document.addEventListener('change', async e => {
  const el = e.target;
  if (el.dataset.task) {
    const expanded = Array.from(document.querySelectorAll('.weeks details'), d => d.open);
    state.done[el.dataset.task] = el.checked;
    save();
    render();
    document.querySelectorAll('.weeks details').forEach((d, i) => d.open = expanded[i]);
    const input = document.querySelector('[data-task="' + el.dataset.task + '"]');
    input?.focus({preventScroll: true});
    return;
  }
  if (el.id === 'weekpick') changeWeek(+el.value);
  if (el.id === 'phase') {
    programFilter = el.value;
    render();
  }
  if (el.id === 'group') {
    group = el.value;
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
  if (e.target.id === 'notetext') {
    state.notes[w] = e.target.value;
    const ok = save();
    if ($('#notelist')) $('#notelist').innerHTML = noteLinks();
    $('#savestatus').textContent = ok ? 'Note enregistrée sur cet appareil' : 'Stockage indisponible';
  }
});
$('#menu').onclick = () => {
  const open = document.body.classList.toggle('menuopen');
  $('#menu').setAttribute('aria-expanded', String(open));
  if (open) $('#nav a').focus();
};
$('#shade').onclick = closeMenu;
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeMenu();
});
$('#nav').onclick = closeMenu;
window.addEventListener('hashchange', route);
window.addEventListener('storage', e => {
  if (e.key === key && e.newValue) {
    try {
      state = validateBackup({version: 1, ...JSON.parse(e.newValue)});
      render();
    } catch {
    }
  }
});
route();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
