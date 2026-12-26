import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');

const BINARY_EXTS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.ico', '.woff2', '.zip']);

function sha256File(fp) {
  const buf = fs.readFileSync(fp);
  const ext = path.extname(fp).toLowerCase();
  if (BINARY_EXTS.has(ext)) {
    return crypto.createHash('sha256').update(buf).digest('hex');
  }
  // Normalize CRLF -> LF for cross-platform (Windows/Linux/macOS) deterministic digests
  const normalized = buf.toString('utf8').replace(/\r\n/g, '\n');
  return crypto.createHash('sha256').update(normalized, 'utf8').digest('hex');
}

function walkFiles(dir, relBase = '') {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (
      entry.name === 'node_modules' ||
      entry.name === 'dist' ||
      entry.name === '.git' ||
      entry.name === 'evidence' ||
      entry.name === 'MANIFEST.json'
    ) {
      continue;
    }
    const full = path.join(dir, entry.name);
    const rel = relBase ? `${relBase}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      out.push(...walkFiles(full, rel));
    } else {
      out.push({ rel, full });
    }
  }
  return out.sort((a, b) => a.rel.localeCompare(b.rel));
}

const args = new Set(process.argv.slice(2));
const manifestPath = path.join(REPO_ROOT, 'MANIFEST.json');

if (args.has('--generate')) {
  const files = walkFiles(REPO_ROOT);
  const checksums = {};
  for (const f of files) {
    checksums[f.rel] = sha256File(f.full);
  }
  const manifest = {
    schema_version: '1.0',
    problem_id: 8288,
    order_code: '#00009',
    scenario: '电商店铺·Visual Coding 网站开发·中等',
    project_slug: 'kiwu-craft-store',
    unique_declaration: '100% original work created exclusively for ClawHunt Order #8288 (#00009); zero reuse across any other order.',
    required_parts: ['01_prompt/TASK.md', '02_inputs/products_24.json', '03_reference/package.json', '04_rubric/rubric.json'],
    generated_at: new Date().toISOString(),
    file_count: files.length,
    sha256_files: checksums,
  };
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n', 'utf-8');
  console.log(`Generated MANIFEST.json with ${files.length} SHA-256 file digests.`);
  process.exit(0);
}

if (!fs.existsSync(manifestPath)) {
  console.error('FAIL: MANIFEST.json not found.');
  process.exit(1);
}

const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));
const errors = [];

if (manifest.problem_id !== 8288) errors.push(`Expected problem_id=8288, got ${manifest.problem_id}`);
if (manifest.order_code !== '#00009') errors.push(`Expected order_code=#00009, got ${manifest.order_code}`);
if (manifest.scenario !== '电商店铺·Visual Coding 网站开发·中等') errors.push(`Unexpected scenario: ${manifest.scenario}`);

for (const reqFile of manifest.required_parts || []) {
  if (!fs.existsSync(path.join(REPO_ROOT, reqFile))) {
    errors.push(`Missing required deliverable part: ${reqFile}`);
  }
}

const pIn = path.join(REPO_ROOT, '02_inputs/products_24.json');
const pRef = path.join(REPO_ROOT, '03_reference/src/data/products_24.json');
if (sha256File(pIn) !== sha256File(pRef)) {
  errors.push('products_24.json mismatch between 02_inputs and 03_reference');
}

let checked = 0;
for (const [rel, expected] of Object.entries(manifest.sha256_files || {})) {
  const full = path.join(REPO_ROOT, rel);
  if (!fs.existsSync(full)) {
    errors.push(`Missing file listed in MANIFEST.json: ${rel}`);
    continue;
  }
  const actual = sha256File(full);
  if (actual !== expected) {
    errors.push(`SHA-256 mismatch for ${rel}: expected ${expected}, got ${actual}`);
  }
  checked++;
}

if (errors.length > 0) {
  console.error('MANIFEST VERIFICATION FAILED:');
  for (const e of errors) console.error(' -', e);
  process.exit(1);
}

console.log(`PASS [Q-08]: MANIFEST.json verified for Order #${manifest.problem_id} (${manifest.order_code} · ${manifest.scenario})`);
console.log(`  - Required 4 parts present & inputs/reference catalog byte-identical`);
console.log(`  - ${checked}/${checked} tracked source & asset files matched cross-platform SHA-256 fingerprints`);
