import { escapeHTML } from "../utils/dom.js";

export function connectView(state = {}) {
  const message = state.message || "";
  return `
    <main class="gate-screen">
      <section class="gate-card" aria-labelledby="gate-title">
        <div class="gate-brand"><span class="gate-brand__crest">J</span><span>JIRAIGA<small>THE WORLD OF WORK</small></span></div>
        <div class="gate-intro">
          <span class="eyebrow">A NEW ADVENTURE AWAITS</span>
          <h1 id="gate-title">Your work,<br><em>reimagined.</em></h1>
          <p>Connect your Taiga account and step into your team's world.</p>
        </div>
        <form id="connect-form" class="gate-form">
          <label>Access token<input name="access_token" type="password" autocomplete="off" placeholder="Taiga access token" required /></label>
          <label>Refresh token<input name="refresh_token" type="password" autocomplete="off" placeholder="Taiga refresh token" required /></label>
          <label>Session ID<input name="session_id" type="password" autocomplete="off" placeholder="Taiga x-session-id" required /></label>
          <p class="form-note">Credentials are sent directly to Jiraiga API and stored server-side. They are never saved in browser storage.</p>
          <button class="gate-submit" type="submit"><span>Connect to Taiga</span><span aria-hidden="true">↗</span></button>
          <p id="connect-message" class="gate-message" role="status" aria-live="polite">${escapeHTML(message)}</p>
        </form>
        <footer class="gate-footer"><span>CONNECTED TO YOUR SELF-HOSTED TAIGA</span><span>JIRAIGA · 0.10</span></footer>
      </section>
      <aside class="gate-art" aria-hidden="true">
        <div class="gate-art__sun"></div><div class="gate-art__mountain gate-art__mountain--back"></div>
        <div class="gate-art__mountain gate-art__mountain--front"></div>
        <div class="gate-art__path"></div>
        <div class="gate-art__caption"><span>01 / THE GATE</span><strong>Beyond the ordinary.</strong><small>One world. One team. Shared quests.</small></div>
        <span class="gate-art__spark gate-art__spark--one">✦</span><span class="gate-art__spark gate-art__spark--two">✧</span>
      </aside>
    </main>`;
}
