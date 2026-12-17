export function renderLayout(content, active = "dashboard", user = null) {
  const name = user?.full_name || user?.full_name_display || user?.username || "Taiga user";
  const initials = name.trim().split(/\s+/).slice(0, 2).map((part) => part[0] || "").join("").toUpperCase();
  return `
    <div class="app-shell">
      <aside class="sidebar">
        <a class="brand" href="#/dashboard" aria-label="Jiraiga dashboard">
          <span class="brand-mark">J</span>
          <span><strong>JIRAIGA</strong><small>PROJECT ADVENTURE</small></span>
        </a>
        <div class="workspace-label">WORKSPACE</div>
        <nav class="primary-nav" aria-label="Navigasi utama">
          <a href="#/dashboard" class="${active === "dashboard" ? "is-active" : ""}"><span class="nav-icon">⌂</span> Overview</a>
          <a href="#/projects" class="${active === "projects" ? "is-active" : ""}"><span class="nav-icon">▦</span> Projects</a>
          <a href="#/world" class="${active === "world" ? "is-active" : ""}"><span class="nav-icon">◇</span> World</a>
        </nav>
        <div class="sidebar-bottom">
          <a href="#/connect" class="${active === "connect" ? "is-active" : ""}"><span class="nav-icon">⇄</span> Taiga connection</a>
          <div class="sidebar-note"><span class="connection-dot"></span> Self-hosted Taiga</div>
        </div>
      </aside>
      <main class="main-area">
        <header class="topbar">
          <div class="breadcrumb">Jiraiga <span>/</span> ${active === "connect" ? "Taiga connection" : active[0].toUpperCase() + active.slice(1)}</div>
          <div class="user-chip"><span class="avatar">${initials || "J"}</span><span>${name}</span></div>
        </header>
        <section class="page-content">${content}</section>
      </main>
    </div>`;
}
