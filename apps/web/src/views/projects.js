import { escapeHTML } from "../utils/dom.js";

export function projectsView(projects = [], selectedId = null) {
  const cards = projects.map((project) => {
    const id = project.id ?? project.slug ?? "";
    const name = project.name || project.slug || "Untitled project";
    const description = project.description || "No project description available.";
    const members = Array.isArray(project.members) ? project.members.length : null;
    return `<button class="project-card ${String(id) === String(selectedId) ? "is-selected" : ""}" data-project-id="${escapeHTML(id)}" type="button">
      <span class="project-card-top"><span class="project-glyph">✧</span><span class="project-arrow">↗</span></span>
      <strong>${escapeHTML(name)}</strong><p>${escapeHTML(description)}</p>
      <span class="project-meta">${members === null ? "Taiga project" : `${members} members`} <span>Open world →</span></span>
    </button>`;
  }).join("");
  return `<div class="page-heading"><div><div class="eyebrow">YOUR WORKSPACE</div><h1>Projects</h1><p>Pilih project Taiga untuk membuka ruang kerja Jiraiga.</p></div><button class="button button-secondary" id="reload-projects" type="button">↻ Refresh</button></div>
    <div class="section-toolbar"><span>${projects.length} project${projects.length === 1 ? "" : "s"} available</span><span>Synced from Taiga</span></div>
    <div class="project-grid">${cards || `<div class="empty-state"><span>▦</span><h2>No projects found</h2><p>Pastikan akun Taiga memiliki akses ke setidaknya satu project.</p><a class="button button-secondary" href="#/connect">Review connection</a></div>`}</div>`;
}
