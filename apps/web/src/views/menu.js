import { escapeHTML } from "../utils/dom.js";

export function menuView(projects = [], user = null, query = "", message = "") {
  const name = user?.full_name || user?.username || "Adventurer";
  const filtered = projects.filter(project => {
    const value = `${project.name || ""} ${project.description || ""} ${project.slug || ""}`.toLowerCase();
    return value.includes(query.toLowerCase());
  });
  const cards = filtered.map((project, index) => {
    const id = project.id ?? project.slug ?? "";
    const title = project.name || project.slug || "Untitled world";
    const description = project.description || "A world waiting to be explored.";
    const memberCount = Array.isArray(project.members) ? project.members.length : null;
    return `<button class="world-card" type="button" data-enter-world="${escapeHTML(id)}">
      <span class="world-card__index">WORLD ${String(index + 1).padStart(2, "0")}</span>
      <span class="world-card__sigil" aria-hidden="true">${["✧","❖","⌘","◇"][index % 4]}</span>
      <span class="world-card__content"><strong>${escapeHTML(title)}</strong><small>${escapeHTML(description)}</small></span>
      <span class="world-card__meta">${memberCount === null ? "TAIGA PROJECT" : `${memberCount} MEMBERS`}<b>ENTER WORLD ↗</b></span>
    </button>`;
  }).join("");
  return `<main class="menu-screen">
    <header class="menu-header"><a class="menu-brand" href="#/menu"><span>J</span> JIRAIGA</a><div class="menu-user"><span class="online-indicator"></span><span>${escapeHTML(name)}</span><button id="disconnect" class="text-button" type="button">Disconnect</button></div></header>
    <section class="menu-intro"><div><span class="eyebrow">WORLD SELECTION</span><h1>Choose your <em>destination.</em></h1><p>Every project is a world. Choose one to continue your journey.</p></div><div class="menu-count"><strong>${projects.length.toString().padStart(2,"0")}</strong><span>WORLDS<br>DISCOVERED</span></div></section>
    ${message ? `<p class="menu-message" role="status">${escapeHTML(message)}</p>` : ""}
    <div class="world-search"><span aria-hidden="true">⌕</span><input id="world-search" type="search" value="${escapeHTML(query)}" placeholder="Find a world by name..." aria-label="Search projects" /><kbd>SEARCH</kbd></div>
    <section class="world-grid" aria-label="Available worlds">${cards}<div class="world-empty" ${cards ? "hidden" : ""}><span>✧</span><h2>${query ? "No worlds found" : "No worlds available"}</h2><p>${query ? "Try another search term." : "This Taiga account does not have any accessible projects yet."}</p></div></section>
    <footer class="menu-footer"><span>JIRAIGA / WORLD GATE</span><span>YOUR TEAM'S WORKSPACE, REIMAGINED</span><span>0.10.3</span></footer>
  </main>`;
}
