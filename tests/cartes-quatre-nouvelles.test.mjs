// Lot « 4 nouvelles cartes » (25/12/2026, décision de Pierre, accord du pilote) : Vigio, Kiffo, Louez Malin, RDV Bons Plans — JavaScript pur (node --test tests/*.test.mjs).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, dirname } from 'node:path';

const RACINE = join(dirname(fileURLToPath(import.meta.url)), '..');
const html = () => readFileSync(join(RACINE, 'index.html'), 'utf8');
const cartes = () => [...html().matchAll(/<article class="carte">([\s\S]*?)<\/article>/g)].map((m) => m[1]);
const titreDe = (c) => c.match(/<h3 class="titre">([\s\S]*?)<\/h3>/)[1].replace(/&nbsp;/g, ' ');

const ORDRE = ['Portamalin', 'AllergenCheck', 'Vigio', 'Kiffo', 'Louez Malin', 'RDV Bons Plans', 'Elya', 'Anti-Gaspi du Coin', 'Virées - Mons', 'Gustavita Coach', 'Afrivita Diaspora', 'Afrivita', 'CCAPP', 'Squad Révision Maths CEB'];

// Couleurs prises dans le CSS de chaque appli : vigio/public/style.css:2, kiffo/public/styles.css:5, louez-malin/public/styles.css:6, rdv-bons-plans/src/serveur/public/style.css:4.
const NOUVELLES = [
  { titre: 'Vigio', nom: 'vigio', lien: 'https://vigio.eipdecision.be/', couleur: '#14213D', marche: 'Arnaques et courriers expliqués · Belgique et France', texte: 'Message suspect, courrier administratif, heures creuses&nbsp;: Vigio vérifie et vous explique, simplement.' },
  { titre: 'Kiffo', nom: 'kiffo', lien: 'https://kiffo.eipdecision.be/', couleur: '#1E1B4B', marche: 'Cadeaux virtuels · jeunes et familles', texte: 'Des cartes cadeaux virtuelles à offrir dès 1&nbsp;€, entre amis, en classe ou en famille.' },
  { titre: 'Louez Malin', nom: 'louez-malin', lien: 'https://louez.eipdecision.be/', couleur: '#1B2340', marche: 'Location entre particuliers · Benelux, France, Allemagne', texte: 'Louez, vendez ou donnez près de chez vous&nbsp;: outils, tonnelles, matériel de fête et services.' },
  { titre: 'RDV Bons Plans', nom: 'rdv-bons-plans', lien: 'https://rdv.eipdecision.be/', couleur: '#7A1F2B', marche: 'Rendez-vous à prix réduit · Belgique', texte: 'Les rendez-vous encore libres chez les pros près de chez vous, à prix réduit.' },
];

const carte = (titre) => {
  const trouvees = cartes().filter((c) => titreDe(c) === titre);
  assert.equal(trouvees.length, 1, `carte « ${titre} » introuvable ou en double`);
  return trouvees[0];
};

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

// 30/12/2026 — passage à 14 cartes (Portamalin, AllergenCheck), accord du pilote
// 30/12/2026 — passage à 14 cartes, Portamalin et AllergenCheck en tête (décision de Pierre) : décompte et rangs décalés de 2, rien d'autre ne change (accord écrit du pilote)
test('N1 — 14 cartes dans l\'ordre : Portamalin, AllergenCheck, puis les 4 du 25/12 avant Elya', () => {
  assert.deepEqual(cartes().map(titreDe), ORDRE);
});

test('N2 — titre, badge En ligne, marché et texte exacts', () => {
  for (const n of NOUVELLES) {
    const c = carte(n.titre);
    assert.ok(c.includes(`<span class="badge en-ligne">En ligne</span>`), `${n.titre} : badge « En ligne » attendu`);
    assert.ok(c.includes(`<p class="marche">${n.marche}</p>`), `${n.titre} : marché attendu « ${n.marche} »`);
    assert.ok(c.includes(`<p class="texte">${n.texte}</p>`), `${n.titre} : texte attendu « ${n.texte} »`);
  }
});

// 25/12/2026 — ajout de ?depuis=eip (bouton Retour à l'accueil EIP), accord du pilote
test('N3 — bouton « Ouvrir l\'appli » et lien du visuel identique au bouton', () => {
  for (const n of NOUVELLES) {
    const c = carte(n.titre);
    assert.ok(c.includes(`<a class="bouton plein petit" href="${n.lien}?depuis=eip">Ouvrir l'appli</a>`), `${n.titre} : bouton « Ouvrir l'appli » vers ${n.lien} attendu`);
    assert.ok(c.includes(`<a class="visuel" href="${n.lien}?depuis=eip" tabindex="-1"><img src="visuels/${n.nom}.jpg" alt="Visuel de présentation de ${n.titre}" width="900" height="900" loading="lazy" decoding="async"></a>`), `${n.titre} : lien du visuel ≠ lien du bouton ou balise inattendue`);
  }
});

test('N4 — fichiers visuel (900×900, ≤ 200 Ko) et logo présents, logo référencé dans la vignette', () => {
  for (const n of NOUVELLES) {
    const v = join(RACINE, 'visuels', `${n.nom}.jpg`);
    assert.ok(existsSync(v), `visuels/${n.nom}.jpg absent`);
    const buf = readFileSync(v);
    assert.ok(statSync(v).size <= 200000, `visuels/${n.nom}.jpg : ${buf.length} octets > 200000`);
    assert.deepEqual(dimensionsJpeg(buf), { w: 900, h: 900 }, `visuels/${n.nom}.jpg : 900×900 attendu`);
    const l = join(RACINE, 'logos', `${n.nom}.svg`);
    assert.ok(existsSync(l), `logos/${n.nom}.svg absent`);
    assert.ok(readFileSync(l, 'utf8').includes('<svg'), `logos/${n.nom}.svg : pas un SVG`);
    assert.ok(carte(n.titre).includes(`<div class="logo-appli"><img src="logos/${n.nom}.svg" alt="" width="32" height="32"></div>`), `${n.titre} : logo de la vignette attendu`);
  }
});

test('N5 — fond de la vignette = couleur principale de l\'appli', () => {
  for (const n of NOUVELLES) {
    assert.ok(carte(n.titre).includes(`<div class="vignette" style="background:${n.couleur}" aria-hidden="true">`), `${n.titre} : fond ${n.couleur} attendu`);
  }
});

test('N6 — aucun bandeau Partenaires recherchés sur les 4 nouvelles cartes', () => {
  for (const n of NOUVELLES) {
    const c = carte(n.titre);
    assert.ok(!c.includes('bandeau-partenaires'), `${n.titre} : bandeau présent`);
    assert.ok(!c.includes('Partenaires recherchés'), `${n.titre} : mention « Partenaires recherchés » présente`);
  }
});

// 25/12/2026 — marque de provenance : lien du visuel = lien du bouton, avec depuis=eip une seule fois (décision de Pierre, accord du pilote)
// 30/12/2026 — passage à 14 cartes (Portamalin, AllergenCheck), accord du pilote
// 30/12/2026 — passage à 14 cartes, Portamalin et AllergenCheck en tête (décision de Pierre) : décompte et rangs décalés de 2, rien d'autre ne change (accord écrit du pilote)
test('N7 — les 14 cartes : lien du visuel identique au bouton, depuis=eip une seule fois', () => {
  const toutes = cartes();
  assert.equal(toutes.length, 14);
  for (const c of toutes) {
    const titre = titreDe(c);
    const visuel = c.match(/<a class="visuel" href="([^"]*)"/);
    const bouton = c.match(/<a class="bouton[^"]*" href="([^"]*)"/);
    assert.ok(visuel && bouton, `${titre} : lien du visuel ou du bouton introuvable`);
    assert.equal(visuel[1], bouton[1], `${titre} : lien du visuel ≠ lien du bouton`);
    assert.equal((bouton[1].match(/depuis=eip/g) || []).length, 1, `${titre} : depuis=eip attendu une seule fois`);
    assert.ok(/[?&]depuis=eip$/.test(bouton[1]), `${titre} : l'adresse doit se terminer par ?depuis=eip ou &depuis=eip`);
    const avant = bouton[1].replace(/[?&]depuis=eip$/, '');
    assert.equal(bouton[1], avant + (avant.includes('?') ? '&' : '?') + 'depuis=eip', `${titre} : séparateur incorrect`);
  }
});
