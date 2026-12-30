// Lot « VISUELS sur les cartes produits » (12/11/2026, décision de Pierre) — JavaScript pur (node --test tests/*.test.mjs).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, dirname } from 'node:path';

const RACINE = join(dirname(fileURLToPath(import.meta.url)), '..');
const html = () => readFileSync(join(RACINE, 'index.html'), 'utf8');

const CARTES = [
  ['CCAPP', 'ccapp'],
  ['Afrivita', 'afrivita-cameroun'],
  ['Afrivita Diaspora', 'afrivita-diaspora'],
  ['Gustavita Coach', 'gustavita'],
  ['Squad Révision Maths&nbsp;CEB', 'squad'],
  ['Virées&nbsp;- Mons', 'virees'],
  // 24/11/2026 : cartes Anti-Gaspi et Elya ajoutées après Virées (accord du pilote).
  ['Anti-Gaspi du Coin', 'anti-gaspi'],
  ['Elya', 'elya'],
  // 25/12/2026 : 4 nouvelles cartes avant Elya (accord du pilote) ; CARTES étendue pour que S1-S4 les couvrent et que le décompte de S2 reste exact.
  ['Vigio', 'vigio'],
  ['Kiffo', 'kiffo'],
  ['Louez Malin', 'louez-malin'],
  ['RDV Bons Plans', 'rdv-bons-plans'],
  // 30/12/2026 — passage à 14 cartes (Portamalin, AllergenCheck), accord du pilote
  // 30/12/2026 : Portamalin et AllergenCheck (décision de Pierre, accord écrit du pilote)
  ['Portamalin', 'portamalin'],
  ['AllergenCheck', 'allergencheck'],
];

const carte = (titre) => {
  const toutes = [...html().matchAll(/<article class="carte">([\s\S]*?)<\/article>/g)].map((m) => m[1]);
  const trouvees = toutes.filter((c) => c.includes(`<h3 class="titre">${titre}</h3>`));
  assert.equal(trouvees.length, 1, `carte « ${titre} » introuvable ou en double`);
  return trouvees[0];
};
const vignette = (c) => c.match(/<div class="vignette[ "][\s\S]*?(?=<div class="corps">)/)[0];
const visuel = (titre) => {
  const m = vignette(carte(titre)).match(/<a\b[^>]*>\s*<img\b[^>]*\bsrc="visuels\/[^"]*"[^>]*>\s*<\/a>/);
  return m ? m[0] : null;
};
const attr = (balise, nom) => (balise.match(new RegExp(`\\b${nom}="([^"]*)"`)) || [])[1];

// Dimensions réelles d'un JPEG (lecture du marqueur SOFn).
const dimensionsJpeg = (buf) => {
  let i = 2;
  while (i < buf.length) {
    if (buf[i] !== 0xff) { i++; continue; }
    const m = buf[i + 1];
    if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return { h: buf.readUInt16BE(i + 5), w: buf.readUInt16BE(i + 7) };
    i += 2 + buf.readUInt16BE(i + 2);
  }
  throw new Error('SOF introuvable');
};

test('S1 — chaque carte concernée contient un <img> vers visuels/<nom>.jpg', () => {
  for (const [titre, nom] of CARTES) {
    const v = visuel(titre);
    assert.ok(v, `${titre} : <a><img src="visuels/…"></a> absent de la vignette`);
    assert.equal(attr(v.match(/<img\b[^>]*>/)[0], 'src'), `visuels/${nom}.jpg`, `${titre} : src attendu visuels/${nom}.jpg`);
  }
});

test('S2 — chaque visuels/*.jpg existe, signature JPEG, 200 000 octets maximum', () => {
  for (const [, nom] of CARTES) {
    const f = join(RACINE, 'visuels', `${nom}.jpg`);
    assert.ok(existsSync(f), `visuels/${nom}.jpg absent`);
    const buf = readFileSync(f);
    assert.ok(buf[0] === 0xff && buf[1] === 0xd8, `visuels/${nom}.jpg : signature JPEG (FF D8) absente`);
    assert.ok(buf.length <= 200000, `visuels/${nom}.jpg : ${buf.length} octets > 200000`);
  }
  const jpgs = readdirSync(join(RACINE, 'visuels')).filter((f) => f.endsWith('.jpg'));
  assert.equal(jpgs.length, CARTES.length, 'nombre de fichiers visuels/*.jpg inattendu');
});

test('S3 — alt non vide, loading="lazy", decoding="async", width/height = dimensions réelles', () => {
  for (const [titre, nom] of CARTES) {
    const v = visuel(titre);
    assert.ok(v, `${titre} : visuel absent`);
    const img = v.match(/<img\b[^>]*>/)[0];
    assert.ok((attr(img, 'alt') || '').trim().length > 0, `${titre} : alt vide ou absent`);
    assert.equal(attr(img, 'loading'), 'lazy', `${titre} : loading="lazy" attendu`);
    assert.equal(attr(img, 'decoding'), 'async', `${titre} : decoding="async" attendu`);
    const d = dimensionsJpeg(readFileSync(join(RACINE, 'visuels', `${nom}.jpg`)));
    assert.equal(attr(img, 'width'), String(d.w), `${titre} : width attendu ${d.w}`);
    assert.equal(attr(img, 'height'), String(d.h), `${titre} : height attendu ${d.h}`);
  }
});

test('S4 — chaque <img> est dans un lien identique au bouton de SA carte', () => {
  for (const [titre] of CARTES) {
    const v = visuel(titre);
    assert.ok(v, `${titre} : visuel absent`);
    const bouton = carte(titre).match(/<a class="bouton[^"]*" href="([^"]*)"/);
    assert.ok(bouton, `${titre} : bouton introuvable`);
    assert.equal(attr(v.match(/^<a\b[^>]*>/)[0], 'href'), bouton[1], `${titre} : adresse du lien ≠ adresse du bouton`);
  }
});

// 12/11/2026 : visuel C validé par Pierre pour Afrivita Cameroun ; S5 vérifie désormais que les 6 cartes ont un visuel (accord du pilote).
// 24/11/2026 : cartes Anti-Gaspi et Elya ajoutées après Virées (accord du pilote) → 8 cartes.
// 25/12/2026 — passage à 12 cartes (Vigio, Kiffo, Louez Malin, RDV Bons Plans), accord du pilote
// 30/12/2026 — passage à 14 cartes (Portamalin, AllergenCheck), accord du pilote
// 30/12/2026 — passage à 14 cartes, Portamalin et AllergenCheck en tête (décision de Pierre) : décompte et rangs décalés de 2, rien d'autre ne change (accord écrit du pilote)
test('S5 — les 14 cartes produits ont chacune un visuel', () => {
  assert.equal(CARTES.length, 14, 'il doit y avoir 14 cartes produits');
  for (const [titre] of CARTES) {
    assert.ok(vignette(carte(titre)).includes('visuels/'), `${titre} : aucun visuel dans la vignette`);
  }
});

test('S6 — aucun src d\'image ne pointe vers une adresse externe', () => {
  const srcs = [...html().matchAll(/<img\b[^>]*\bsrc="([^"]*)"/g)].map((m) => m[1]);
  assert.ok(srcs.length > 0, 'aucune image trouvée');
  for (const s of srcs) assert.ok(!/^(https?:)?\/\//i.test(s) && !s.startsWith('data:'), `src externe : ${s}`);
});

// 12/11/2026 : décision du pilote — sur les cartes avec visuel, le petit logo est masqué.
test('S7 — sur les cartes avec visuel, le petit logo est masqué', () => {
  assert.ok(html().includes('.vignette:has(> .visuel) .logo-appli{display:none}'), 'règle CSS .vignette:has(> .visuel) .logo-appli{display:none} absente de index.html');
});
