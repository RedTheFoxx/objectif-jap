const groups = [
  [
    'Base',
    'あいうえお かきくけこ さしすせそ たちつてと なにぬねの はひふへほ まみむめも やゆよ らりるれろ わをん',
    'a i u e o ka ki ku ke ko sa shi su se so ta chi tsu te to na ni nu ne no ha hi fu he ho ma mi mu me mo ya yu yo ra ri ru re ro wa wo n'
  ],
  [
    'Variantes', 'がぎぐげご ざじずぜぞ だぢづでど ばびぶべぼ ぱぴぷぺぽ',
    'ga gi gu ge go za ji zu ze zo da ji zu de do ba bi bu be bo pa pi pu pe po'
  ]
];
export const decks = {
  hiragana: [],
  katakana: []
};
function add(h, r, group) {
  const k = Array.from(h, c => String.fromCharCode(c.charCodeAt(0) + 96)).join('');
  decks.hiragana.push({char: h, r, group});
  decks.katakana.push({char: k, r, group});
}
for (const [group, chars, romaji] of groups) {
  const sounds = romaji.split(' ');
  [...chars.replaceAll(' ', '')].forEach((c, i) => add(c, sounds[i], group));
}
for (const [base, stem] of [
         ['き', 'ky'], ['し', 'sh'], ['ち', 'ch'], ['に', 'ny'], ['ひ', 'hy'], ['み', 'my'], ['り', 'ry'],
         ['ぎ', 'gy'], ['じ', 'j'], ['び', 'by'], ['ぴ', 'py']]) {
  [...'ゃゅょ'].forEach((c, i) => add(base + c, stem + 'auo'[i], 'Combinaisons'));
}
export function shuffle(list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
