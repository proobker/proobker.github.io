/* ----------------------------------------------------
   Refresh Projects Data
   Fetches live metadata for the curated project repos
   and writes assets/projects.json for the site to read.
   Runs as a GitHub Action with GITHUB_TOKEN; also runs
   locally against the public API (no token required).
----------------------------------------------------- */

import { writeFileSync } from 'fs';

const GITHUB_USER = 'proobker';
const HEADERS = {
  'Accept': 'application/vnd.github+json',
  'X-GitHub-Api-Version': '2022-11-28',
  ...(process.env.GITHUB_TOKEN ? { 'Authorization': `Bearer ${process.env.GITHUB_TOKEN}` } : {})
};

// Curated showcase: 4 featured (arc-tier) projects first, then the index.
// Optional overrides: title, description, homepage, store, preview.
// `private: { language, year }` keeps a private repo listed, without a source link.
const MANIFEST = [
  {
    name: 'cracked', tier: 'primary', art: 'assets/project-cracked.svg',
    preview: 'assets/preview-cracked.jpg',
    private: { language: 'GDScript', year: 2026 },
    homepage: 'https://cracked.rabidahal.com.np',
    description: 'A neon room-clearing 3D FPS for Android. Procedural levels, boss rooms, nine guns and an endless mode. Live on Google Play.',
    store: { label: 'Google Play', url: 'https://play.google.com/store/apps/details?id=com.cracked.pro' }
  },
  {
    name: 'qst', tier: 'primary', art: 'assets/qst-logo.svg',
    preview: 'assets/preview-qst.jpg',
    homepage: 'https://qst.rabidahal.com.np'
  },
  {
    name: 'rakshyaa', tier: 'primary', title: 'RAKSHYAA V2', art: 'assets/project-rakshyaa.svg',
    preview: 'assets/preview-rakshyaa.jpg',
    homepage: 'https://rakshyaapp.github.io',
    description: 'Native Kotlin rebuild of the women’s safety app: SOS countdown for trusted contacts, live location, encrypted evidence, with a Cloudflare Workers backend and admin portal.',
    store: { label: 'Google Play', url: 'https://play.google.com/store/apps/details?id=com.rakshyaa.rakshyaa' }
  },
  {
    name: 'pran-rekha', tier: 'primary', title: 'PRAN REKHA', art: 'assets/project-pranrekha.svg',
    preview: 'assets/preview-pran-rekha.jpg',
    homepage: 'https://pranrekha.rabidahal.com.np',
    description: 'Emergency patient-record prototype. Patients choose what to share; paramedics get a short-lived, audited view via RFID or QR; hospitals receive pre-arrival alerts.'
  },
  {
    name: 'PQOpay', tier: 'secondary', title: 'PQOPAY', art: 'assets/project-pqopay.svg',
    description: 'Post-quantum offline payments: phones pay each other over animated QR codes. 2nd runner-up and Best Technical Implementation at DeerHack 2026.'
  },
  {
    name: 'Forest-i', tier: 'secondary', title: 'FOREST-I', art: 'assets/project-forest-i.svg',
    description: 'Forest-fire early warning for Nepal from satellite data, ground sensors and a camera. Winner of the Trinity Intra-College Hackathon 2026.'
  },
  { name: 'terrasim',    tier: 'secondary', art: 'assets/project-terrasim.svg', homepage: 'https://terrasim.rabidahal.com.np' },
  { name: 'flight-sim',  tier: 'secondary', art: 'assets/project-flight-sim.svg', homepage: 'https://flightsim.rabidahal.com.np' },
  { name: 'rubiks-solver', tier: 'secondary', art: 'assets/project-rubiks.svg' },
  { name: 'trail-track', tier: 'secondary', art: 'assets/project-trail-track.svg' },
  { name: 'Geo_Quiz',    tier: 'secondary', art: 'assets/project-geo-quiz.svg' }
];

const toTitle = (name) =>
  name.replace(/[_-]+/g, ' ').trim().toUpperCase();

const toTags = (repo) => {
  const year = new Date(repo.created_at).getFullYear();
  const parts = [
    (repo.language || 'MULTI').toUpperCase(),
    `${repo.stargazers_count}★`,
    `${repo.forks_count} FORKS`,
    String(year)
  ];
  return parts.join(' // ');
};

async function fetchAllRepos() {
  let page = 1;
  let all = [];
  let fetched;
  do {
    const res = await fetch(
      `https://api.github.com/users/${GITHUB_USER}/repos?per_page=100&page=${page}`,
      { headers: HEADERS }
    );
    if (!res.ok) throw new Error(`GitHub API error ${res.status}`);
    fetched = await res.json();
    all = all.concat(fetched);
    page += 1;
  } while (fetched.length === 100);
  return all;
}

function enrich(repo, manifestEntry) {
  return {
    name: repo.name,
    title: manifestEntry.title || toTitle(repo.name),
    description: manifestEntry.description || repo.description || '',
    language: repo.language || null,
    stars: repo.stargazers_count ?? 0,
    forks: repo.forks_count ?? 0,
    year: new Date(repo.created_at).getFullYear(),
    updated_at: repo.pushed_at || repo.updated_at || null,
    url: repo.html_url,
    homepage: manifestEntry.homepage || repo.homepage || null,
    art: manifestEntry.art,
    preview: manifestEntry.preview || null,
    store: manifestEntry.store || null,
    tags: toTags(repo),
    tier: manifestEntry.tier
  };
}

async function main() {
  const repos = await fetchAllRepos();
  const byName = new Map(repos.map((r) => [r.name, r]));

  const projects = MANIFEST
    .map((entry) => {
      const repo = byName.get(entry.name)
        || (entry.private && {
          name: entry.name, language: entry.private.language,
          created_at: `${entry.private.year}-07-01`, html_url: null,
          stargazers_count: 0, forks_count: 0
        });
      if (!repo) {
        console.warn(`WARN: repo "${entry.name}" not found, skipping.`);
        return null;
      }
      return enrich(repo, entry);
    })
    .filter(Boolean);

  const arcs = projects.filter((p) => p.tier === 'primary');
  const output = {
    generatedAt: new Date().toISOString(),
    arcs,
    projects
  };

  writeFileSync('assets/projects.json', JSON.stringify(output, null, 2) + '\n');
  console.log(`wrote assets/projects.json — ${projects.length} projects, ${arcs.length} arcs`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
