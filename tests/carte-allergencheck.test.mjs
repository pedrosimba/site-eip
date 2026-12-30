// Lot « Carte AllergenCheck » (30/12/2026, décision de Pierre) — JavaScript pur (node --test tests/*.test.mjs).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const lire = (f) => readFileSync(new URL('../' + f, import.meta.url));
const cartes = () => [...lire('index.html').toString('utf8').matchAll(/<article class="carte">([\s\S]*?)<\/article>/g)].map((m) => m[1]);
const LIEN = 'https://allergencheck.eipdecision.be/pro?depuis=eip';

test('AC1 — AllergenCheck est la deuxième carte, en ligne, sans bandeau partenaires', () => {
  const c = cartes()[1];
  assert.ok(c.includes('<h3 class="titre">AllergenCheck</h3>'));
  assert.ok(c.includes('<span class="badge en-ligne">En ligne</span>'));
  // 30/12/2026 — correction d'une faute de frappe, accord du pilote
  assert.ok(!c.includes('Partenaires recherchés'));
});
test('AC2 — textes exacts', () => {
  const c = cartes()[1];
  assert.ok(c.includes('<p class="marche">Allergènes de la carte · hôtels et maisons gastronomiques</p>'));
  assert.ok(c.includes('<p class="texte">Vos clients scannent un QR code et voient les allergènes que vous déclarez pour chaque plat, en 6 langues.</p>'));
});
test('AC3 — bouton et visuel mènent à la même adresse', () => {
  const c = cartes()[1];
  assert.ok(c.includes(`<a class="bouton plein petit" href="${LIEN}">Ouvrir l'appli</a>`));
  assert.ok(c.includes(`<a class="visuel" href="${LIEN}" tabindex="-1">`));
});
test('AC4 — visuel JPEG de 200 Ko maximum, logo SVG', () => {
  const v = lire('visuels/allergencheck.jpg');
  assert.equal(v.readUInt16BE(0), 0xffd8);
  assert.ok(v.length <= 200000);
  assert.ok(lire('logos/allergencheck.svg').toString('utf8').includes('<svg'));
});
test('AC5 — mots interdits par Pierre absents de la carte (28/12/2026)', () => {
  for (const mot of ['label', 'certifi', 'garanti', 'sans allergène']) assert.ok(!cartes()[1].toLowerCase().includes(mot), mot);
});
