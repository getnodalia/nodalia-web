import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Keep links working for repositories that have not moved into the organization yet.
const PERSONAL_REPOS = new Set(['nodalia-cards', 'nodalia-cards-engine', 'apps-nodalia', 'nodalia-roborock-custom-map', 'studium']);
const repoOwner = (name) => PERSONAL_REPOS.has(name) ? 'danielmigueltejedor' : 'getnodalia';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const githubRepo = (name) => `https://github.com/${repoOwner(name)}/${name}`;
const rawAsset = (repo, assetPath, branch = 'main') =>
  `https://raw.githubusercontent.com/${repoOwner(repo)}/${repo}/${branch}/${assetPath}`;

export const brand = {
  name: 'Nodalia',
  email: 'hello@getnodalia.com',
  support: 'support@getnodalia.com',
  sponsors: 'sponsors@getnodalia.com',
  founder: 'daniel@getnodalia.com',
  // Un correo por asunto, con el nombre que se lee en la portada.
  contacts: [
    ['Soporte', 'support@getnodalia.com'], ['Seguridad', 'security@getnodalia.com'], ['Prensa', 'press@getnodalia.com'],
    ['Colaboraciones', 'partnerships@getnodalia.com'], ['Patrocinios', 'sponsors@getnodalia.com'],
    ['Investigación', 'research@getnodalia.com'], ['Aeroespacial', 'aerospace@getnodalia.com'],
  ],
  github: "https://github.com/getnodalia",
  portal: 'https://getnodalia.com',
  instagram: 'https://www.instagram.com/getnodalia/',
  x: 'https://x.com/getnodalia',
};

const iconVersion = (id) =>
  createHash('sha256').update(readFileSync(path.join(root, 'assets', 'icons', `${id}.webp`))).digest('hex').slice(0, 10);

function defineApp(entry) {
  const { id, repo, branch = 'main', previews = [], ...rest } = entry;
  // Every product lives under the portal, getnodalia.com/<id>/, so a new app needs no DNS or Pages project.
  const domain = `${brand.portal}/${id}`;
  // A preview that starts with "/" is served by the product's own page (assets/screens/<id>/ → /<id>/screens/<id>/).
  const asset = (assetPath) => (assetPath.startsWith('/') ? `${domain}${assetPath}` : rawAsset(repo, assetPath, branch));
  return {
    ...rest,
    id,
    domain,
    url: `${domain}/`,
    repoName: repo,
    repo: githubRepo(repo),
    // Icons are self-hosted (assets/icons/<id>.webp, 192px): no third-party request, and they keep
    // loading when GitHub's CDN is slow or blocked. `icon` in apps.json only records where each came from.
    // The version is the picture's own hash: with a fixed address, browsers and Cloudflare kept showing the old
    // drawing for hours after a new one was published.
    icon: `${brand.portal}/icons/${id}.webp?v=${iconVersion(id)}`,
    previews: previews.map(([assetPath, alt]) => [asset(assetPath), alt]),
    // Screenshots that start with /screens/ are served by the product's own page.
    localScreens: previews.map(([assetPath]) => assetPath).filter((assetPath) => assetPath.startsWith('/screens/')),
  };
}

const catalog = JSON.parse(readFileSync(path.join(root, 'data', 'apps.json'), 'utf8'));
export const apps = catalog.map(defineApp);
export const site = JSON.parse(readFileSync(path.join(root, 'data', 'site.json'), 'utf8'));
export const funding = JSON.parse(readFileSync(path.join(root, 'data', 'funding.json'), 'utf8'));
export const repoUrl = githubRepo;
