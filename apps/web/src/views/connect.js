import { escapeHTML } from "../utils/dom.js";

const tokenScript = `(() => {
  const parseStorageItem = (key) => {
    const raw = localStorage.getItem(key);
    if (raw == null) return null;
    try {
      const parsed = JSON.parse(raw);
      return typeof parsed === "string" ? parsed : raw;
    } catch (_) {
      return raw.replace(/^"+|"+$/g, "");
    }
  };

  const payload = {
    access_token: parseStorageItem("token"),
    refresh_token: parseStorageItem("refresh"),
    session_id: window.taiga?.sessionId ?? null,
  };

  console.log(JSON.stringify(payload, null, 2));
  return payload;
})();`;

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
          <label for="connect-payload">Taiga session JSON</label>
          <textarea id="connect-payload" name="payload" rows="7" spellcheck="false" autocomplete="off" autocapitalize="off" placeholder='Paste the JSON copied from the Taiga console' required></textarea>
          <p class="form-note">The credentials are sent to Jiraiga API and stored server-side. They are not saved in browser storage or printed in Jiraiga logs.</p>
          <button class="gate-submit" type="submit"><span>Connect to Taiga</span><span aria-hidden="true">↗</span></button>
          <p id="connect-message" class="gate-message" role="status" aria-live="polite">${escapeHTML(message)}</p>
          <button id="show-connect-guide" class="gate-guide-link" type="button">How do I get this JSON?</button>
        </form>
          <footer class="gate-footer"><span>CONNECTED TO YOUR SELF-HOSTED TAIGA</span><span>JIRAIGA · 0.10.3</span></footer>
      </section>
      <aside class="gate-art" aria-hidden="true">
        <div class="gate-art__sun"></div><div class="gate-art__mountain gate-art__mountain--back"></div>
        <div class="gate-art__mountain gate-art__mountain--front"></div>
        <div class="gate-art__path"></div>
        <div class="gate-art__caption"><span>01 / THE GATE</span><strong>Beyond the ordinary.</strong><small>One world. One team. Shared quests.</small></div>
        <span class="gate-art__spark gate-art__spark--one">✦</span><span class="gate-art__spark gate-art__spark--two">✧</span>
      </aside>
      <section class="connect-guide" id="connect-guide" role="dialog" aria-modal="true" aria-labelledby="connect-guide-title">
        <div class="connect-guide__panel">
          <div class="connect-guide__header"><span class="eyebrow">TAIGA AUTHENTICATION</span><button id="close-connect-guide" class="connect-guide__close" type="button" aria-label="Close guide">×</button></div>
          <h2 id="connect-guide-title">Connect your Taiga session</h2>
          <p class="connect-guide__lead">Open Taiga in another browser tab and make sure you are logged in to <strong>projects.digitaltelkom.id</strong>.</p>
          <ol class="connect-guide__steps">
            <li>Open your logged-in Taiga tab.</li>
            <li>Open Developer Tools with <kbd>F12</kbd>, then choose the <strong>Console</strong> tab.</li>
            <li>Paste this script into the Console and press <kbd>Enter</kbd>.</li>
            <li>Copy the JSON object printed in the Console, then paste it into the field on this page.</li>
          </ol>
          <pre class="connect-guide__code"><code>${escapeHTML(tokenScript)}</code></pre>
          <button id="copy-connect-script" class="connect-guide__copy" type="button">Copy script</button>
          <p class="connect-guide__warning"><strong>Security warning:</strong> the JSON contains your access token, refresh token, and session ID. Never share it in chat, screenshots, or Git repositories. Paste it only into this Jiraiga connection page. If any field is <code>null</code>, check that the Taiga tab is logged in and run the script again.</p>
          <button id="close-connect-guide-continue" class="gate-submit connect-guide__continue" type="button"><span>I've got the JSON — continue</span><span aria-hidden="true">↓</span></button>
        </div>
      </section>
    </main>`;
}
