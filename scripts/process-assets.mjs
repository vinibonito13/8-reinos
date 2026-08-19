// Sprint 0: renomeia as fichas originais para o id do characters.json,
// gera os retratos recortados (grade/inspetor) e otimiza logo + mapa.
// Rodar com: node scripts/process-assets.mjs
import sharp from "sharp";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const SOURCE_DIR = "C:\\Users\\vini_\\Desktop\\Nova pasta (4)";

const NAME_TO_ID = {
  Akmyn: "akmyn",
  Blaze: "blaze",
  Corvus: "corvus",
  Dreikus: "dreikus",
  Frascco: "frascco",
  Hella: "hella",
  Jaryn: "jaryn",
  Kallen: "kallen",
  Luciuz: "luciuz",
  "Mestre Lo": "mestre-lo",
  Shin: "shin",
  Torek: "torek",
  Virus: "virus",
  Z9: "z9",
  Zafira: "zafira",
  Zubaru: "zubaru",
};

// Caixa de recorte do retrato, em fração da ficha inteira (3240x1920).
// Testada visualmente contra 6 fichas diferentes: isola a arte central,
// evita o placar de habilidades (esquerda), o medidor de XP (direita)
// e a barra de status (rodapé).
const PORTRAIT_BOX = { x0: 0.34, x1: 0.69, y0: 0.105, y1: 0.92 };

async function main() {
  const fullDir = path.join(ROOT, "public/characters/full");
  const portraitDir = path.join(ROOT, "public/characters/portrait");
  await fs.mkdir(fullDir, { recursive: true });
  await fs.mkdir(portraitDir, { recursive: true });

  for (const [name, id] of Object.entries(NAME_TO_ID)) {
    const srcPath = path.join(SOURCE_DIR, `${name} Oficial.jpg.jpeg`);
    const buf = await fs.readFile(srcPath);
    const img = sharp(buf);
    const meta = await img.metadata();
    const { width: w, height: h } = meta;

    // ficha completa, otimizada para web (still zoomable)
    await sharp(buf)
      .resize({ width: 1800, withoutEnlargement: true })
      .jpeg({ quality: 82, mozjpeg: true })
      .toFile(path.join(fullDir, `${id}.jpg`));

    // retrato recortado, para grade e inspetor
    const box = {
      left: Math.round(w * PORTRAIT_BOX.x0),
      top: Math.round(h * PORTRAIT_BOX.y0),
      width: Math.round(w * (PORTRAIT_BOX.x1 - PORTRAIT_BOX.x0)),
      height: Math.round(h * (PORTRAIT_BOX.y1 - PORTRAIT_BOX.y0)),
    };
    await sharp(buf)
      .extract(box)
      .resize({ width: 900, withoutEnlargement: true })
      .jpeg({ quality: 85, mozjpeg: true })
      .toFile(path.join(portraitDir, `${id}.jpg`));

    console.log(`ok  ${name.padEnd(12)} -> ${id}.jpg`);
  }

  // Logo: JPG "preto" = glifo azul sobre fundo preto sólido, sem alpha.
  // O fundo é uniforme o bastante para extrair um PNG com transparência
  // por chroma-key (limiar de luminância), em vez de depender de uma
  // caixa branca por trás sobre interface escura.
  const logoBuf = await fs.readFile(
    path.join(SOURCE_DIR, "Logo Oficial 8 reinos - PRETO.jpg.jpeg")
  );
  const logoResized = await sharp(logoBuf)
    .resize({ width: 800, withoutEnlargement: true })
    .toBuffer();
  const { data, info } = await sharp(logoResized)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const BLACK_THRESHOLD = 18; // 0-255; pixels mais escuros que isso viram transparentes
  for (let i = 0; i < data.length; i += info.channels) {
    const r = data[i], g = data[i + 1], b = data[i + 2];
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    if (lum < BLACK_THRESHOLD) {
      data[i + 3] = 0;
    } else if (lum < BLACK_THRESHOLD * 4) {
      // borda: atenua gradualmente pra evitar serrilhado duro
      data[i + 3] = Math.round((lum / (BLACK_THRESHOLD * 4)) * 255);
    }
  }
  await sharp(data, { raw: info })
    .png()
    .toFile(path.join(ROOT, "public/logo-8-reinos.png"));

  // Mapa: usado uma única vez (tela inicial), otimizado e bem menor que o original (11811x7876).
  const mapBuf = await fs.readFile(
    path.join(SOURCE_DIR, "Mapa BETA 8 reinos - sem casas.jpg.jpeg")
  );
  await sharp(mapBuf, { limitInputPixels: false })
    .resize({ width: 2400, withoutEnlargement: true })
    .jpeg({ quality: 80, mozjpeg: true })
    .toFile(path.join(ROOT, "public/mapa-8-reinos.jpg"));

  console.log("logo + mapa ok");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
