import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import https from 'node:https';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const TEXTURES_DIR = path.join(ROOT_DIR, 'public', 'textures');

const TEXTURES = [
  '2k_sun.jpg',
  '2k_mercury.jpg',
  '2k_venus_surface.jpg',
  '2k_venus_atmosphere.jpg',
  '2k_earth_daymap.jpg',
  '2k_earth_nightmap.jpg',
  '2k_earth_clouds.jpg',
  '2k_moon.jpg',
  '2k_mars.jpg',
  '2k_jupiter.jpg',
  '2k_saturn.jpg',
  '2k_saturn_ring_alpha.png',
  '2k_uranus.jpg',
  '2k_neptune.jpg',
  '2k_stars_milky_way.jpg',
];

const BASE_URL = 'https://www.solarsystemscope.com/textures/download/';
const MIN_BYTES = 10 * 1024;
const force = process.argv.includes('--force');

function hasValidMagicBytes(filename, buf) {
  if (buf.length < MIN_BYTES) return false;
  if (filename.endsWith('.jpg') || filename.endsWith('.jpeg')) {
    return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (filename.endsWith('.png')) {
    return buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  }
  return false;
}

async function isValidLocalFile(filepath, filename) {
  try {
    const info = await stat(filepath);
    if (!info.isFile() || info.size < MIN_BYTES) return false;
    const buf = await readFile(filepath);
    return hasValidMagicBytes(filename, buf);
  } catch {
    return false;
  }
}

function fetchBufferIPv4(url, redirectsLeft = 5) {
  return new Promise((resolve, reject) => {
    const req = https.get(
      url,
      {
        family: 4,
        timeout: 30000,
      },
      (res) => {
        const status = res.statusCode ?? 0;
        if (status >= 300 && status < 400 && res.headers.location && redirectsLeft > 0) {
          res.resume();
          const nextUrl = new URL(res.headers.location, url).toString();
          resolve(fetchBufferIPv4(nextUrl, redirectsLeft - 1));
          return;
        }
        if (status !== 200) {
          res.resume();
          reject(new Error(`HTTP ${status} for ${url}`));
          return;
        }
        const contentType = res.headers['content-type'] ?? '';
        if (!contentType.startsWith('image/')) {
          res.resume();
          reject(new Error(`Unexpected Content-Type "${contentType}" for ${url}`));
          return;
        }
        const chunks = [];
        res.on('data', (chunk) => chunks.push(chunk));
        res.on('end', () => resolve(Buffer.concat(chunks)));
        res.on('error', reject);
      },
    );
    req.on('timeout', () => {
      req.destroy(new Error(`Timeout downloading ${url}`));
    });
    req.on('error', reject);
  });
}

async function downloadTexture(filename) {
  const destPath = path.join(TEXTURES_DIR, filename);

  if (!force && (await isValidLocalFile(destPath, filename))) {
    const info = await stat(destPath);
    console.log(`[SKIP] ${filename} (${Math.round(info.size / 1024)} KB)`);
    return;
  }

  const url = `${BASE_URL}${filename}`;
  const buffer = await fetchBufferIPv4(url);

  if (!hasValidMagicBytes(filename, buffer)) {
    throw new Error(`Invalid image signature or too small (${buffer.length} bytes) for ${filename}`);
  }

  await writeFile(destPath, buffer);
  console.log(`[OK]   ${filename} (${Math.round(buffer.length / 1024)} KB)`);
}

async function main() {
  await mkdir(TEXTURES_DIR, { recursive: true });
  let failed = 0;

  for (const filename of TEXTURES) {
    try {
      await downloadTexture(filename);
    } catch (err) {
      failed += 1;
      console.error(`[FAIL] ${filename}: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  if (failed > 0) {
    console.error(`\nFinished with ${failed} failure(s).`);
    process.exit(1);
  }

  console.log(`\nAll ${TEXTURES.length} textures ready in ${TEXTURES_DIR}`);
}

main();
