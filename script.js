/* ----------------------------------------------------
   Rabi Dahal — Portfolio Logic
   Core scripting: interactions, scroll effects, audio,
   project rendering and GitHub integration.
---------------------------------------------------- */

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// ==========================================
// 1. Audio Synth Module (Web Audio API)
// ==========================================
let audioCtx = null;
let isMuted = true;

const muteBtn = document.getElementById('mute-btn');
const soundStatus = document.getElementById('sound-status');

function initAudio() {
  if (audioCtx) return;
  audioCtx = new (window.AudioContext || window.webkitAudioContext)();
}

function playBlip(type) {
  if (isMuted) return;
  initAudio();
  if (!audioCtx) return;

  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }

  const osc = audioCtx.createOscillator();
  const gainNode = audioCtx.createGain();

  osc.connect(gainNode);
  gainNode.connect(audioCtx.destination);

  if (type === 'hover') {
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1200, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(800, audioCtx.currentTime + 0.06);

    gainNode.gain.setValueAtTime(0.03, audioCtx.currentTime);
    gainNode.gain.linearRampToValueAtTime(0.0001, audioCtx.currentTime + 0.06);

    osc.start();
    osc.stop(audioCtx.currentTime + 0.06);
  } else if (type === 'click') {
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(500, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(180, audioCtx.currentTime + 0.12);

    gainNode.gain.setValueAtTime(0.08, audioCtx.currentTime);
    gainNode.gain.linearRampToValueAtTime(0.0001, audioCtx.currentTime + 0.12);

    osc.start();
    osc.stop(audioCtx.currentTime + 0.12);
  }
}

if (muteBtn) {
  muteBtn.addEventListener('click', (e) => {
    e.stopPropagation();

    isMuted = !isMuted;

    if (!isMuted) {
      initAudio();
      soundStatus.textContent = 'On';
      soundStatus.classList.add('active-status');
      muteBtn.setAttribute('aria-pressed', 'true');
      playBlip('click');
    } else {
      soundStatus.textContent = 'Off';
      soundStatus.classList.remove('active-status');
      muteBtn.setAttribute('aria-pressed', 'false');
    }
  });
}

// ==========================================
// 2. Custom Cursor Module
// ==========================================
const cursor = document.getElementById('custom-cursor');
let cursorX = 0, cursorY = 0;
let targetCursorX = 0, targetCursorY = 0;

window.addEventListener('mousemove', (e) => {
  targetCursorX = e.clientX;
  targetCursorY = e.clientY;
  if (cursor) cursor.classList.add('visible');
});

document.addEventListener('mouseleave', () => {
  if (cursor) cursor.classList.remove('visible');
});

function updateCursorPosition() {
  if (!cursor) return;
  cursorX += (targetCursorX - cursorX) * 0.2;
  cursorY += (targetCursorY - cursorY) * 0.2;
  cursor.style.transform = `translate3d(${cursorX}px, ${cursorY}px, 0) translate(-50%, -50%)`;
}

function setupCursorHovers() {
  const HOVER_SELECTOR = 'a, button, .project-row';
  const hoverableDescendant = (el) => el && el.closest && el.closest(HOVER_SELECTOR);
  let hoveredEl = null;

  document.addEventListener('mouseover', (e) => {
    const hit = hoverableDescendant(e.target);
    if (hit && hit !== hoveredEl) {
      hoveredEl = hit;
      if (cursor) cursor.classList.add('active');
      playBlip('hover');
    }
  });

  document.addEventListener('mouseout', (e) => {
    if (!hoveredEl) return;
    const nextHoverable = e.relatedTarget ? hoverableDescendant(e.relatedTarget) : null;
    if (nextHoverable !== hoveredEl) {
      hoveredEl = null;
      if (cursor) cursor.classList.remove('active');
    }
  });

  document.addEventListener('click', (e) => {
    if (hoverableDescendant(e.target)) {
      playBlip('click');
    }
  });
}

// ==========================================
// 3. Typography Split & Magnetism Module
// ==========================================
function setupTextSplitting() {
  const textSplitElements = document.querySelectorAll('.text-split');
  textSplitElements.forEach(element => {
    const originalText = element.textContent.trim();
    element.setAttribute('aria-label', originalText);
    element.textContent = '';

    const words = originalText.split(/\s+/);
    words.forEach((word, i) => {
      const wordSpan = document.createElement('span');
      wordSpan.classList.add('word');
      wordSpan.setAttribute('aria-hidden', 'true');

      [...word].forEach(char => {
        const span = document.createElement('span');
        span.textContent = char;
        span.classList.add('letter-hover');
        wordSpan.appendChild(span);
      });

      element.appendChild(wordSpan);

      if (i < words.length - 1) {
        element.appendChild(document.createTextNode(' '));
      }
    });
  });
}

function setupMagneticButtons() {
  if (prefersReducedMotion) return;
  const magneticButtons = document.querySelectorAll('.hover-btn');
  magneticButtons.forEach(btn => {
    btn.addEventListener('mousemove', (e) => {
      const rect = btn.getBoundingClientRect();
      const x = e.clientX - rect.left - rect.width / 2;
      const y = e.clientY - rect.top - rect.height / 2;
      btn.style.transform = `translate(${x * 0.15}px, ${y * 0.25}px)`;
    });
    btn.addEventListener('mouseleave', () => {
      btn.style.transform = '';
    });
  });
}

// ==========================================
// 4. Scroll triggers, Navigation, counter & timeline
// ==========================================
let statsTriggered = false;

function fireStatsCounter() {
  const statNumbers = document.querySelectorAll('.stat-num');

  statNumbers.forEach(stat => {
    const target = parseInt(stat.getAttribute('data-target')) || 0;
    const suffix = stat.getAttribute('data-suffix') || '';

    if (prefersReducedMotion) {
      stat.textContent = target + suffix;
      return;
    }

    const duration = 1600;
    const startTime = performance.now();

    function updateCounter(currentTime) {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);

      const easeProgress = 1 - Math.pow(1 - progress, 3);
      stat.textContent = Math.floor(easeProgress * target);

      if (progress < 1) {
        requestAnimationFrame(updateCounter);
      } else {
        stat.textContent = target + suffix;
      }
    }
    requestAnimationFrame(updateCounter);
  });
}

function triggerStatsCounter() {
  statsTriggered = true;
  fireStatsCounter();
}

function setupScrollObservers() {
  const sections = document.querySelectorAll('.scroll-section');
  const navItems = document.querySelectorAll('.nav-item');

  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('section-in-view');

      if (entry.target.id === 'sec-03' && !statsTriggered) {
        triggerStatsCounter();
      }
    });
  }, { root: null, rootMargin: '0px 0px -10% 0px', threshold: 0.05 });

  const navObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const secIndex = entry.target.id.replace('sec-', '');
      navItems.forEach(item => {
        const isActive = item.getAttribute('data-sec') === secIndex;
        item.classList.toggle('active', isActive);
        if (isActive) {
          item.setAttribute('aria-current', 'true');
        } else {
          item.removeAttribute('aria-current');
        }
      });
    });
  }, { root: null, rootMargin: '-45% 0px -50% 0px', threshold: 0 });

  sections.forEach(section => {
    revealObserver.observe(section);
    navObserver.observe(section);
  });
}

function trackScrollPositions() {
  // Dim the WebGL reactor once the hero is behind us so body copy stays readable
  document.body.classList.toggle('past-hero', window.scrollY > window.innerHeight * 0.55);

  const timelineRight = document.querySelector('.timeline-right');
  const timelineFill = document.getElementById('timeline-progress');

  if (!timelineRight || !timelineFill) return;

  const rect = timelineRight.getBoundingClientRect();
  const viewportAnchor = window.innerHeight * 0.6;
  const percent = Math.min(Math.max(((viewportAnchor - rect.top) / rect.height) * 100, 0), 100);
  timelineFill.style.height = `${percent}%`;
}

// ==========================================
// 5. Floating Previews Module (Section 05)
// ==========================================
function setupFloatingPreviews() {
  const previewBox = document.getElementById('floating-preview');
  const previewImg = document.getElementById('preview-img');
  if (!previewBox || !previewImg) return;
  if (window.matchMedia('(pointer: coarse)').matches) return;

  const projectRowOf = (el) => el && el.closest && el.closest('.project-row');

  document.addEventListener('mouseover', (e) => {
    const row = projectRowOf(e.target);
    if (row) {
      previewImg.src = row.getAttribute('data-preview');
      previewBox.classList.add('visible');
    }
  });

  document.addEventListener('mousemove', (e) => {
    const row = projectRowOf(e.target);
    if (!row || !previewBox.classList.contains('visible')) return;

    previewBox.style.left = `${e.clientX + 24}px`;
    previewBox.style.top = `${e.clientY + 24}px`;
  });

  document.addEventListener('mouseout', (e) => {
    if (!projectRowOf(e.target)) return;
    const nextRow = e.relatedTarget ? projectRowOf(e.relatedTarget) : null;
    if (nextRow) return;
    previewBox.classList.remove('visible');
  });
}

// ==========================================
// 6. Projects + GitHub Integration (Live + Fallback)
// ==========================================
const ghRepos = document.getElementById('gh-repos');
const ghFollowers = document.getElementById('gh-followers');
const ghUpdated = document.getElementById('gh-updated');

const fallbackProjects = [
  {"name":"cracked","title":"CRACKED","description":"A neon room-clearing 3D FPS for Android. Procedural levels, boss rooms, nine guns and an endless mode. Live on Google Play.","language":"GDScript","stars":0,"forks":0,"year":2026,"url":null,"homepage":"https://cracked.rabidahal.com.np","art":"assets/project-cracked.svg","preview":"assets/preview-cracked.jpg","store":{"label":"Google Play","url":"https://play.google.com/store/apps/details?id=com.cracked.pro"},"tier":"primary"},
  {"name":"qst","title":"QST","description":"qst turns real life into an RPG-style social adventure game. Players receive AI-generated quests based on hobbies and location, complete quests with proof uploads, and earn XP/badges when more than 50% of their friends approve the completion post.","language":"TypeScript","stars":1,"forks":0,"year":2026,"url":"https://github.com/proobker/qst","homepage":"https://qst.rabidahal.com.np","art":"assets/qst-logo.svg","preview":"assets/preview-qst.jpg","store":null,"tier":"primary"},
  {"name":"rakshyaa","title":"RAKSHYAA V2","description":"Native Kotlin rebuild of the women’s safety app: SOS countdown for trusted contacts, live location, encrypted evidence, with a Cloudflare Workers backend and admin portal.","language":"Kotlin","stars":2,"forks":1,"year":2026,"url":"https://github.com/proobker/rakshyaa","homepage":"https://rakshyaapp.github.io","art":"assets/project-rakshyaa.svg","preview":"assets/preview-rakshyaa.jpg","store":{"label":"Google Play","url":"https://play.google.com/store/apps/details?id=com.rakshyaa.rakshyaa"},"tier":"primary"},
  {"name":"pran-rekha","title":"PRAN REKHA","description":"Emergency patient-record prototype. Patients choose what to share; paramedics get a short-lived, audited view via RFID or QR; hospitals receive pre-arrival alerts.","language":"TypeScript","stars":0,"forks":0,"year":2026,"url":"https://github.com/proobker/pran-rekha","homepage":"https://pranrekha.rabidahal.com.np","art":"assets/project-pranrekha.svg","preview":"assets/preview-pran-rekha.jpg","store":null,"tier":"primary"},
  {"name":"PQOpay","title":"PQOPAY","description":"Post-quantum offline payments: phones pay each other over animated QR codes. 2nd runner-up and Best Technical Implementation at DeerHack 2026.","language":"Kotlin","stars":0,"forks":0,"year":2026,"url":"https://github.com/proobker/PQOpay","homepage":null,"art":"assets/project-pqopay.svg","preview":null,"store":null,"tier":"secondary"},
  {"name":"Forest-i","title":"FOREST-I","description":"Forest-fire early warning for Nepal from satellite data, ground sensors and a camera. Winner of the Trinity Intra-College Hackathon 2026.","language":"Python","stars":0,"forks":0,"year":2026,"url":"https://github.com/proobker/Forest-i","homepage":null,"art":"assets/project-forest-i.svg","preview":null,"store":null,"tier":"secondary"},
  {"name":"terrasim","title":"TERRASIM","description":"","language":"Python","stars":0,"forks":0,"year":2026,"url":"https://github.com/proobker/terrasim","homepage":"https://terrasim.rabidahal.com.np","art":"assets/project-terrasim.svg","preview":null,"store":null,"tier":"secondary"},
  {"name":"flight-sim","title":"FLIGHT SIM","description":"SkyMesh - Failure-Resilient Peer-to-Peer Aircraft Conflict Resolution Simulator","language":"Python","stars":0,"forks":0,"year":2026,"url":"https://github.com/proobker/flight-sim","homepage":"https://flightsim.rabidahal.com.np","art":"assets/project-flight-sim.svg","preview":null,"store":null,"tier":"secondary"},
  {"name":"rubiks-solver","title":"RUBIKS SOLVER","description":"An web page that guides user to solve a rubik's cube and learn notation and stuff","language":"TypeScript","stars":0,"forks":0,"year":2026,"url":"https://github.com/proobker/rubiks-solver","homepage":"https://rubiks.rabidahal.com.np","art":"assets/project-rubiks.svg","preview":null,"store":null,"tier":"secondary"},
  {"name":"trail-track","title":"TRAIL TRACK","description":"Turn your photos into animated trails on a map","language":"TypeScript","stars":0,"forks":0,"year":2026,"url":"https://github.com/proobker/trail-track","homepage":null,"art":"assets/project-trail-track.svg","preview":null,"store":null,"tier":"secondary"},
  {"name":"Geo_Quiz","title":"GEO QUIZ","description":"A fun and interactive quiz game where players guess countries of the world. Test your geography knowledge with a simple word challenge","language":"Python","stars":1,"forks":0,"year":2025,"url":"https://github.com/proobker/Geo_Quiz","homepage":null,"art":"assets/project-geo-quiz.svg","preview":null,"store":null,"tier":"secondary"}
];

const fallbackProjectsData = {
  arcs: fallbackProjects.filter((p) => p.tier === 'primary'),
  projects: fallbackProjects
};

const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (ch) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[ch]));

const pad = (n) => String(n).padStart(2, '0');

const describe = (proj) => proj.description || 'Source code and notes on GitHub.';

const repoItemMarkup = (repo, index) => `
  <a class="repo-item" href="${escapeHtml(repo.url || repo.html_url)}" target="_blank" rel="noreferrer noopener">
    <div class="repo-index font-mono">${pad(index + 1)}</div>
    <div class="repo-main">
      <div class="repo-title">${escapeHtml(repo.title || repo.name)}</div>
      <div class="repo-desc">${escapeHtml(describe(repo))}</div>
    </div>
    <div class="repo-info font-mono">${escapeHtml(repo.language || '—')} · ${repo.stars ?? 0}★</div>
  </a>
`;

const storeLinkMarkup = (store) => {
  if (!store) return '';
  return store.url
    ? `<a href="${escapeHtml(store.url)}" target="_blank" rel="noreferrer noopener">${escapeHtml(store.label)} ↗</a>`
    : `<span class="arc-badge">${escapeHtml(store.label)}</span>`;
};

const arcMarkup = (proj, index) => `
  <article class="grid-span-6 arc-container">
    <a class="arc-reactor" href="${escapeHtml(proj.homepage || proj.url)}" target="_blank" rel="noreferrer noopener" aria-label="Open ${escapeHtml(proj.title)}">
      <img src="${escapeHtml(proj.art)}" alt="" class="reactor-casing" loading="lazy">
      ${proj.preview
        ? `<img src="${escapeHtml(proj.preview)}" alt="" class="reactor-preview" loading="lazy" aria-hidden="true">`
        : '<div class="reactor-core" aria-hidden="true"></div>'}
    </a>
    <div class="arc-meta">
      <div class="arc-index font-mono">${pad(index + 1)} / ${escapeHtml(proj.year)}</div>
      <h3 class="arc-title">${escapeHtml(proj.title)}</h3>
      <p class="arc-desc">${escapeHtml(describe(proj))}</p>
      <ul class="arc-tags font-mono">
        <li class="tag">${escapeHtml(proj.language || 'Multi')}</li>
        <li class="tag">${proj.stars ?? 0}★</li>
      </ul>
      <div class="arc-links font-mono">
        ${proj.homepage ? `<a href="${escapeHtml(proj.homepage)}" target="_blank" rel="noreferrer noopener">Live demo ↗</a>` : ''}
        ${storeLinkMarkup(proj.store)}
        ${proj.url ? `<a href="${escapeHtml(proj.url)}" target="_blank" rel="noreferrer noopener">Source ↗</a>` : ''}
      </div>
    </div>
  </article>
`;

const projectRowMarkup = (proj, index) => `
  <tr class="project-row" data-preview="${escapeHtml(proj.preview || proj.art)}" data-href="${escapeHtml(proj.homepage || proj.url)}" tabindex="0">
    <td class="font-mono row-index">${pad(index + 1)}</td>
    <td class="display-row-title">${escapeHtml(proj.title)}</td>
    <td class="col-desc row-desc">${escapeHtml(describe(proj))}</td>
    <td class="font-mono">${escapeHtml(proj.language || '—')}</td>
    <td class="font-mono">${escapeHtml(proj.year)}</td>
  </tr>
`;

function setupProjectRowLinks() {
  const tableBody = document.getElementById('project-table-body');
  if (!tableBody) return;

  const openRow = (row) => {
    const href = row && row.getAttribute('data-href');
    if (href) window.open(href, '_blank', 'noopener');
  };

  tableBody.addEventListener('click', (e) => openRow(e.target.closest('.project-row')));
  tableBody.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') openRow(e.target.closest('.project-row'));
  });
}

function renderProjectsData(data) {
  const arcGallery = document.getElementById('arc-gallery');
  const tableBody = document.getElementById('project-table-body');
  const repoList = document.getElementById('gh-repo-list');
  const statProjects = document.getElementById('stat-projects');

  if (arcGallery) arcGallery.innerHTML = data.arcs.map(arcMarkup).join('');
  if (tableBody) tableBody.innerHTML = data.projects.map(projectRowMarkup).join('');
  if (repoList) repoList.innerHTML = data.projects.filter((p) => p.url).slice(0, 6).map(repoItemMarkup).join('');

  if (statProjects) {
    statProjects.setAttribute('data-target', String(data.projects.length));
    if (statsTriggered) fireStatsCounter();
  }
}

async function loadProjectsData() {
  try {
    const res = await fetch('assets/projects.json');
    if (!res.ok) throw new Error('projects snapshot unavailable');
    renderProjectsData(await res.json());
  } catch (error) {
    renderProjectsData(fallbackProjectsData);
  }
}

async function loadGitHubData() {
  if (!ghRepos || !ghFollowers || !ghUpdated) return;

  const setGitHubStats = (user) => {
    ghRepos.textContent = String(user.public_repos ?? '—');
    ghFollowers.textContent = String(user.followers ?? '—');
    ghUpdated.textContent = user.updated_at
      ? new Date(user.updated_at).toLocaleDateString(undefined, { year: 'numeric', month: 'short' })
      : '—';

    const statRepos = document.getElementById('stat-repos');
    const statFollowers = document.getElementById('stat-followers');
    if (statRepos) statRepos.setAttribute('data-target', String(user.public_repos ?? 0));
    if (statFollowers) statFollowers.setAttribute('data-target', String(user.followers ?? 0));

    if (statsTriggered) {
      fireStatsCounter();
    }
  };

  try {
    const userRes = await fetch("https://api.github.com/users/proobker");
    if (!userRes.ok) throw new Error("GitHub API unavailable");
    setGitHubStats(await userRes.json());
  } catch (error) {
    ghRepos.textContent = '—';
    ghFollowers.textContent = '—';
    ghUpdated.textContent = '—';
  }
}

// ==========================================
// 7. Frame Loop & Initialization
// ==========================================
function loop() {
  updateCursorPosition();
  trackScrollPositions();
  requestAnimationFrame(loop);
}

function init() {
  setupTextSplitting();
  setupCursorHovers();
  setupMagneticButtons();
  setupScrollObservers();
  setupFloatingPreviews();
  setupProjectRowLinks();
  loadProjectsData();
  loadGitHubData();

  requestAnimationFrame(loop);
}

// Module scripts are deferred, so DOMContentLoaded may already have fired.
if (document.readyState === 'loading') {
  window.addEventListener('DOMContentLoaded', init);
} else {
  init();
}

// Block double/triple-click word & line selection (spam-clicking the tank kept
// highlighting text). Click-and-drag selection still works for copying.
document.addEventListener('mousedown', (e) => {
  if (e.detail > 1) e.preventDefault();
});

// --- MOBILE MENU LOGIC ---
const mobileMenuBtn = document.getElementById('mobile-menu-btn');
const sidebarNav = document.getElementById('sidebar-nav');
const navBackdrop = document.getElementById('nav-backdrop');

if (mobileMenuBtn && sidebarNav) {
  const setMenu = (open) => {
    sidebarNav.classList.toggle('menu-open', open);
    mobileMenuBtn.classList.toggle('menu-open', open);
    mobileMenuBtn.setAttribute('aria-expanded', String(open));
    document.body.classList.toggle('menu-active', open);
  };
  const closeMenu = () => setMenu(false);

  mobileMenuBtn.addEventListener('click', () => {
    setMenu(!sidebarNav.classList.contains('menu-open'));
  });

  sidebarNav.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', closeMenu);
  });

  if (navBackdrop) navBackdrop.addEventListener('click', closeMenu);

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && sidebarNav.classList.contains('menu-open')) {
      closeMenu();
      mobileMenuBtn.focus();
    }
  });

  // Close the drawer if the viewport grows into the desktop rail layout
  window.matchMedia('(min-width: 1024px)').addEventListener('change', (e) => {
    if (e.matches) closeMenu();
  });
}

// --- MOBILE TOP BAR: slide away while scrolling down, return on scroll up ---
(() => {
  const mobileQuery = window.matchMedia('(max-width: 1023px)');
  let lastY = window.scrollY;
  let ticking = false;

  const update = () => {
    ticking = false;
    const y = window.scrollY;
    const delta = y - lastY;
    if (!mobileQuery.matches || document.body.classList.contains('menu-active') || y < 80) {
      document.body.classList.remove('topbar-hidden');
    } else if (delta > 6) {
      document.body.classList.add('topbar-hidden');
    } else if (delta < -6) {
      document.body.classList.remove('topbar-hidden');
    }
    if (Math.abs(delta) > 6 || y < 80) lastY = y;
  };

  window.addEventListener('scroll', () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  }, { passive: true });
})();
