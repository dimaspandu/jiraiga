import { escapeHTML } from "../utils/dom.js";

export function connectView(state = {}) {
  const connected = Boolean(state.connected);
  const user = state.user || {};
  const displayName = user.full_name_display || user.full_name || user.username || "Taiga user";
  return `
    <div class="page-heading">
      <div><div class="eyebrow">ACCOUNT & INTEGRATION</div><h1>Connect to Taiga</h1>
      <p>Hubungkan Jiraiga dengan instance Taiga self-hosted milik tim.</p></div>
      <span class="status-pill ${connected ? "is-online" : "is-offline"}"><i></i>${connected ? "Connected" : "Not connected"}</span>
    </div>
    <div class="connect-grid">
      <article class="panel connect-panel">
        <div class="panel-heading"><div><h2>Connection credentials</h2><p>Token disimpan di backend Jiraiga, bukan di browser.</p></div><span class="step-number">01</span></div>
        <form id="connect-form" class="form-stack">
          <label>Taiga access token<input name="access_token" type="password" autocomplete="off" placeholder="Paste access token" required /></label>
          <label>Taiga refresh token<input name="refresh_token" type="password" autocomplete="off" placeholder="Paste refresh token" required /></label>
          <label>Taiga session ID<input name="session_id" type="password" autocomplete="off" placeholder="Paste x-session-id" required /></label>
          <p class="form-hint">Ambil ketiga nilai dari sesi Taiga yang sudah login. Jangan membagikan nilainya kepada siapa pun.</p>
          <div class="form-actions"><button class="button button-primary" type="submit">Connect account <span>→</span></button><button class="button button-quiet" type="button" id="check-connection">Check status</button></div>
          <div id="connect-message" class="inline-message" role="status">${state.message ? escapeHTML(state.message) : ""}</div>
        </form>
      </article>
      <aside class="panel connection-info">
        <div class="info-symbol">⇄</div><h2>Secure connection</h2>
        <p>Jiraiga menggunakan backend sebagai perantara komunikasi dengan Taiga.</p>
        <ul><li>Token tidak dikembalikan ke frontend.</li><li>Session Jiraiga menggunakan cookie HttpOnly.</li><li>Request Taiga diteruskan melalui Go API.</li></ul>
        ${connected ? `<div class="connected-user"><span class="avatar">${escapeHTML((displayName[0] || "T").toUpperCase())}</span><div><strong>${escapeHTML(displayName)}</strong><small>Taiga account verified</small></div></div><button id="disconnect" class="button button-danger button-block" type="button">Disconnect Taiga</button>` : ""}
      </aside>
    </div>`;
}
