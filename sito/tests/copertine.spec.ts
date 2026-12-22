import { expect, test } from '@playwright/test';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import { leggiCrediti } from '../src/lib/crediti.mjs';
import { ordineDeiTemi } from '../src/lib/ordine-temi.mjs';
import { copertineDeiContenuti, leggiCopertine } from '../src/lib/copertine.mjs';
import { codifica, contrastoDelTitolo, posterizza, ritaglio, TONI } from '../src/lib/posterizza.mjs';

// Registro e trattamento delle copertine (#53, DESIGN.md «Copertine»), senza browser.

const voce = (tema: string, cambi: Record<string, unknown> = {}) => ({
  tema,
  file: `${tema}.jpg`,
  sha256: 'a'.repeat(64),
  titolo: 'Un corridoio',
  autore: 'Autrice di prova',
  fonte: 'https://commons.wikimedia.org/wiki/File:Prova.jpg',
  archivio: 'Wikimedia Commons',
  licenza: 'CC BY-SA 4.0',
  licenza_url: 'https://creativecommons.org/licenses/by-sa/4.0/',
  presa_il: '2026-12-22',
  alt: 'Un corridoio vuoto.',
  fuoco: { telefono: [0.5, 0.5], largo: [0.5, 0.5] },
  ...cambi,
});
const TEMI = ['fisco', 'sanita'];
const registro = (...voci: unknown[]) => JSON.stringify({ temi: voci }); // JSON è YAML valido

test.describe('registro', () => {
  test('vuoto o completo va bene, con la regolazione standard', () => {
    expect(leggiCopertine('# nessuna\n', TEMI)).toEqual({ home: undefined, temi: [] });
    const [prima] = leggiCopertine(registro(voce('fisco'), voce('sanita')), TEMI).temi;
    expect(prima).toMatchObject({ tema: 'fisco', curva: 6, levigatura: { sfocatura: 1.5, mediana: 9 } });
  });

  test('tutte o nessuna: un registro a metà dice chi manca', () => {
    expect(() => leggiCopertine(registro(voce('fisco')), TEMI)).toThrow(/tutte o nessuna, mancano sanita/);
  });

  test('un tema ignoto o ripetuto ferma la lettura', () => {
    expect(() => leggiCopertine(registro(voce('sport')), TEMI)).toThrow(/non esistono in temi.yaml: sport/);
    expect(() => leggiCopertine(registro(voce('fisco'), voce('fisco')), TEMI)).toThrow(/più di una copertina per fisco/);
  });

  for (const campo of ['autore', 'fonte', 'licenza', 'licenza_url', 'presa_il', 'sha256', 'alt']) {
    test(`senza ${campo} la voce non passa`, () => {
      expect(() => leggiCopertine(registro(voce('fisco', { [campo]: undefined })), TEMI)).toThrow(new RegExp(`voce 1: ${campo}`));
    });
  }

  for (const licenza of ['CC BY-NC 4.0', 'CC BY-ND 4.0', 'CC BY-NC-SA 3.0', 'Unsplash', 'CC BY']) {
    test(`la licenza ${licenza} non è ammessa`, () => {
      expect(() => leggiCopertine(registro(voce('fisco', { licenza })), TEMI)).toThrow(/licenza ammessa/);
    });
  }
});

test.describe('registro con le foto sul disco', () => {
  const copia = (modifica: (cartella: string) => void) => {
    const cartella = mkdtempSync(join(tmpdir(), 'elezio-copertine-'));
    try {
      cpSync('tests/contenuti-prova/copertine.yaml', join(cartella, 'copertine.yaml'));
      cpSync('tests/contenuti-prova/copertine', join(cartella, 'copertine'), { recursive: true });
      modifica(cartella);
      return copertineDeiContenuti(cartella, ['fisco', 'sanita', 'ambiente']);
    } finally {
      rmSync(cartella, { recursive: true, force: true });
    }
  };

  test('il registro di prova ha 3 temi e gli 8 fotogrammi della home', () => {
    const { home, temi } = copia(() => {});
    expect(temi.map((t) => t.tema)).toEqual(['fisco', 'sanita', 'ambiente']);
    expect(home?.fotogrammi).toHaveLength(8);
  });

  test('una foto diversa da quella registrata, o mancante, ferma la lettura', () => {
    expect(() => copia((c) => cpSync(join(c, 'copertine/fisco.jpg'), join(c, 'copertine/sanita.jpg')))).toThrow(/sanita\.jpg non è la foto registrata/);
    expect(() => copia((c) => rmSync(join(c, 'copertine/home-3.jpg')))).toThrow(/manca la foto copertine\/home-3\.jpg/);
  });

  test('la home vuole 8 fotogrammi e la nota legale del Parlamento europeo', () => {
    const cambia = (da: RegExp, a: string) => (c: string) => {
      const file = join(c, 'copertine.yaml');
      writeFileSync(file, readFileSync(file, 'utf8').replace(da, a));
    };
    expect(() => copia(cambia(/ {4}- \{ file: home-8.*\n/, ''))).toThrow(/home: fotogrammi/);
    expect(() => copia(cambia(/© Unione europea, 2024/, 'CC BY-NC 4.0'))).toThrow(/home: licenza/);
  });
});

// CREDITS.md è la fonte di /crediti/ (#54): ogni copertina pubblicata ha la sua riga.
test('ogni copertina vera ha la sua riga in CREDITS.md, con autore, fonte e licenza', () => {
  const { home, temi } = copertineDeiContenuti('../contenuti', ordineDeiTemi('../contenuti'));
  expect(temi).toHaveLength(12);
  const foto = leggiCrediti(readFileSync('../CREDITS.md', 'utf8')).find((s) => s.titolo === 'Fotografie')!.righe;
  for (const c of [...temi, ...(home ? [home] : [])]) {
    const riga = foto.find(([, link]) => link === c.fonte);
    expect(riga, c.fonte).toBeDefined();
    expect(riga![0]).toContain(c.autore);
    expect(riga![2]).toContain(c.licenza);
    expect(riga![4]).toBe('incluso');
  }
});

test.describe('posterizzazione', () => {
  // Sfumatura orizzontale da nero a bianco, con il terzo inferiore nero o bianco.
  const foto = (sotto: number) => {
    const [w, h] = [900, 900];
    const px = Buffer.alloc(w * h * 3);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) px.fill(y > h * 0.6 ? sotto : Math.round((255 * x) / w), (y * w + x) * 3, (y * w + x) * 3 + 3);
    return sharp(px, { raw: { width: w, height: h, channels: 3 } }).png().toBuffer();
  };
  const opzioni = { rapporto: 4 / 5, larghezza: 390, fuoco: [0.5, 0.5] as const, curva: 6, levigatura: { sfocatura: 1.5, mediana: 9 } };

  test('dà solo i quattro toni e le misure chieste', async () => {
    const poster = await posterizza(await foto(0), opzioni);
    expect([poster.larghezza, poster.altezza]).toEqual([390, 488]);
    expect([...new Set(poster.toni)].sort()).toEqual([0, 1, 2, 3]);
    expect(TONI[0]).toEqual([0x27, 0x10, 0x02]);
    expect((await sharp(await codifica(poster, 'webp')).metadata()).width).toBe(390);
    expect((await codifica(poster, 'avif')).length).toBeLessThan(80_000);
    const { data } = await sharp(await codifica(poster, 'webp')).raw().toBuffer({ resolveWithObject: true });
    const colori = new Set(Array.from({ length: data.length / 3 }, (_, i) => data.subarray(i * 3, i * 3 + 3).toString('hex')));
    expect([...colori].sort(), 'il WebP è senza perdita').toEqual(['271002', '6d5d52', 'b4aba1', 'faf8f1']);
  });

  test('il titolo in carta passa il 3:1 sul fondo scuro e non su quello chiaro', async () => {
    expect(contrastoDelTitolo(await posterizza(await foto(0), opzioni), 'chiaro')).toBeGreaterThan(3);
    expect(contrastoDelTitolo(await posterizza(await foto(255), opzioni), 'chiaro')).toBeCloseTo(1, 5);
  });

  test('il titolo in inchiostro della home si misura al contrario, sulla fascia alta', async () => {
    const tinta = (grigio: number) => sharp({ create: { width: 400, height: 500, channels: 3, background: { r: grigio, g: grigio, b: grigio } } }).png().toBuffer();
    expect(contrastoDelTitolo(await posterizza(await tinta(240), opzioni), 'scuro')).toBeGreaterThan(3);
    expect(contrastoDelTitolo(await posterizza(await tinta(10), opzioni), 'scuro')).toBeCloseTo(1, 5);
  });

  test('una foto più piccola del ritaglio non viene ingrandita', async () => {
    await expect(posterizza(await foto(0), { ...opzioni, larghezza: 1200 })).rejects.toThrow(/troppo piccola/);
  });

  test('il ritaglio segue il punto e resta dentro la foto', () => {
    expect(ritaglio(1920, 1280, 4 / 5, [0.5, 0.5])).toEqual({ left: 448, top: 0, width: 1024, height: 1280 });
    expect(ritaglio(1920, 1280, 4 / 5, [1, 0.5]).left).toBe(896);
  });
});
