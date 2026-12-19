// npm run deploy — builds the app, gives the source maps to GlitchTip, uploads the rest to R2.
// Works on Windows, Mac and Linux/CI. Needs on PATH: git, glitchtip-cli, rclone. Any failure stops it.
import { execSync } from 'node:child_process';
import { readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

// --- per project (not secrets) ---
const GLITCHTIP_URL = 'https://app.glitchtip.com';
const GLITCHTIP_ORG = 'baha';                       // from the GlitchTip URL
const GLITCHTIP_PROJECT = 'yersen-web';             // from the GlitchTip URL
const BUCKET = 'r2:yersen-frontend';                // from rclone config & Bucket Name
const TURNSTILE_SITE_KEY = '0x4AAAAAAGT6MAi3lS-9042a';  // Cloudflare → Turnstile → this project's widget

// release id = current git commit. Baked into the app (incl. <html data-build>) 
// AND used for the source maps: they must match
const version = execSync('git rev-parse --short HEAD').toString().trim();
const env = { ...process.env, SENTRY_URL: GLITCHTIP_URL, VITE_APP_VERSION: version, VITE_TURNSTILE_SITE_KEY: TURNSTILE_SITE_KEY };
const run = (command) => execSync(command, { stdio: 'inherit', env }); // shows output, throws on failure

// 1. Build into dist/ (also writes hidden .map files)
run('npm run build');

// 2. Source maps → GlitchTip, so crashes show your real files and lines
run(`sentry-cli sourcemaps inject dist`); // stamps ID to each .js & its .map so GlitchTip pairs them
run(`sentry-cli sourcemaps upload dist --release ${version} --org ${GLITCHTIP_ORG} --project ${GLITCHTIP_PROJECT}`);

// 3. Delete the maps: they contain your source code and must never reach the bucket
for (const file of readdirSync('dist', { recursive: true }))
  if (file.endsWith('.map')) rmSync(join('dist', file));

// 4. Upload. Hashed files never change: cached for year. Everything else (index.html): always re-checked
run(`rclone copy dist/assets ${BUCKET}/assets --header-upload "Cache-Control: public, max-age=31536000, immutable"`);
run(`rclone copy dist ${BUCKET} --exclude "assets/**" --header-upload "Cache-Control: no-cache"`);

// 5. Clean up old builds: delete files in assets/ older than 7 days that this build doesn't use.
//    The 7 days lets already-open tabs keep loading the old files.
const keep = join(tmpdir(), 'deploy-keep.txt');
writeFileSync(keep, readdirSync('dist/assets').join('\n'));
run(`rclone delete ${BUCKET}/assets --min-age 7d --exclude-from "${keep}"`);
rmSync(keep);

console.log(`Deployed ${version} - Must be visible on html tag of live website.`);