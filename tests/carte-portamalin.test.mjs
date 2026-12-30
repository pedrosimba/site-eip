// Lot « Carte Portamalin » (30/12/2026, décision de Pierre) — JavaScript pur (node --test tests/*.test.mjs).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const lire = (f) => readFileSync(new URL('../' + f, import.meta.url));
const cartes = () => [...lire('index.html').toString('utf8').matchAll(/<article class="carte">([\s\S]*?)<\/article>/g)].map((m) => m[1]);
const LIEN = 'https://portamalin.eipdecision.be/?depuis=eip';

test('P1 — Portamalin est la première carte, en ligne, sans bandeau partenaires', () => {
  const c = cartes()[0];
  assert.ok(c.includes('<h3 class="titre">Portamalin</h3>'));
  assert.ok(c.includes('<span class="badge en-ligne">En ligne</span>'));
  assert.ok(!c.includes('Partenaires recherchés'));
});
test('P2 — textes exacts', () => {
  const c = cartes()[0];
  assert.ok(c.includes('<p class="marche">Achats et démarches · Belgique et France</p>'));
  assert.ok(c.includes('<p class="texte">Animaux, auto, GSM, cadeaux, lentilles, compta&nbsp;: on vous dit quoi vérifier, puis où aller.</p>'));
});
test('P3 — bouton et visuel mènent à la même adresse', () => {
  const c = cartes()[0];
  assert.ok(c.includes(`<a class="bouton plein petit" href="${LIEN}">Ouvrir l'appli</a>`));
  assert.ok(c.includes(`<a class="visuel" href="${LIEN}" tabindex="-1">`));
});
test('P4 — visuel JPEG de 200 Ko maximum, logo SVG', () => {
  const v = lire('visuels/portamalin.jpg');
  assert.equal(v.readUInt16BE(0), 0xffd8);
  assert.ok(v.length <= 200000);
  assert.ok(lire('logos/portamalin.svg').toString('utf8').includes('<svg'));
});
