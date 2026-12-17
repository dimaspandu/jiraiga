import { escapeHTML } from "../utils/dom.js";

export function dashboardView(projects = [], user = null) {
  const name = user?.full_name_display || user?.full_name || user?.username || "Adventurer";
  const featured = projects.slice(0, 3).map((project) => `<a class="mini-project" href="#/projects"><span class="mini-project-icon">✧</span><span><strong>${escapeHTML(project.name || "Untitled project")}</strong><small>Open project workspace</small></span><span>→</span></a>`).join("");
  return `<div class="welcome-banner"><div><div class="eyebrow">YOUR ADVENTURE STARTS HERE</div><h1>Welcome back, ${escapeHTML(name.split(" ")[0])}.</h1><p>Kelola pekerjaan tim, jelajahi project, dan pantau progress dari satu tempat.</p><a class="button button-primary" href="#/projects">Explore projects <span>→</span></a></div><div class="banner-emblem">✧</div></div>
    <div class="stats-grid"><article class="stat-card"><span>Connected workspace</span><strong>Taiga</strong><small>Self-hosted instance</small></article><article class="stat-card"><span>Available projects</span><strong>${projects.length}</strong><small>Retrieved from Taiga</small></article><article class="stat-card"><span>Experience layer</span><strong>2D World</strong><small>Game engine integrated</small></article></div>
    <div class="section-heading"><div><div class="eyebrow">WORKSPACE</div><h2>Recent projects</h2></div><a href="#/projects">View all →</a></div>
    <div class="mini-project-list">${featured || `<div class="empty-inline">Belum ada project yang dimuat. <a href="#/connect">Hubungkan Taiga</a> atau buka daftar project.</div>`}</div>`;
}
