/* Outreach embed. One tag, no dependencies.
 *   <script src="https://HOST/static/outreach.js" data-key="pk_..." data-host="https://HOST" async></script>
 * Finds contact forms that have a phone field, adds a "Powered by Outreach" mark and a "Call me now" button,
 * and on submit (or button click) sends the lead to Outreach so the AI receptionist calls back in seconds.
 * The site's own submit is never blocked. Nothing is sent unless there is a phone number. */
(function () {
  "use strict";
  if (window.__outreachLoaded) return;
  window.__outreachLoaded = true;

  var script = document.currentScript || (function () { var s = document.getElementsByTagName("script"); return s[s.length - 1]; })();
  var KEY = script.getAttribute("data-key") || "";
  var HOST = (script.getAttribute("data-host") || script.src.replace(/\/static\/outreach\.js.*$/, "")).replace(/\/$/, "");
  var MODE = script.getAttribute("data-mode") || "auto"; // auto | button | form
  var LABEL = script.getAttribute("data-label") || "Call me now";
  var PHONE_RE = /phone|tel|mobile|cell|number/i;
  var NAME_RE = /name|first/i;
  var EMAIL_RE = /email|e-mail/i;
  var MSG_RE = /message|comment|details|notes|help|describe/i;
  if (!KEY) { console.warn("[outreach] missing data-key"); return; }

  var THEME = script.getAttribute("data-theme") || "light";
  var css = "" +
    ".or-wrap{--or-ink:#0B1020;--or-bg:#fff;--or-line:#E1E5EC;--or-muted:#5F6878;--or-ring:#16C784;--or-hold:#F5B82E;--or-ease:cubic-bezier(.23,1,.32,1);" +
      "font:14px/1.45 -apple-system,BlinkMacSystemFont,'Inter',system-ui,sans-serif;color:var(--or-ink);margin:12px 0 0;display:flex;flex-direction:column;gap:10px;text-align:left}" +
    ".or-wrap[data-theme=dark]{--or-ink:#fff;--or-bg:rgba(255,255,255,.06);--or-line:rgba(255,255,255,.14);--or-muted:#98A2B8}" +
    ".or-btn{display:inline-flex;align-items:center;gap:10px;background:var(--or-ink);color:#fff;border:1px solid var(--or-ink);padding:12px 18px;cursor:pointer;font-weight:600;border-radius:999px;font-size:15px;line-height:1;align-self:flex-start;transition:transform 160ms var(--or-ease),background 160ms ease}" +
    ".or-wrap[data-theme=dark] .or-btn{background:var(--or-ring);border-color:var(--or-ring);color:#06281B}" +
    ".or-btn:active{transform:scale(.97)}.or-btn:disabled{opacity:.55;cursor:default;transform:none}" +
    "@media (hover:hover) and (pointer:fine){.or-btn:not(:disabled):hover{background:#1A2446}.or-wrap[data-theme=dark] .or-btn:not(:disabled):hover{background:#19D48E}}" +
    ".or-btn .or-dot{width:8px;height:8px;border-radius:50%;background:var(--or-ring);display:inline-block;box-shadow:0 0 0 0 rgba(22,199,132,.55)}" +
    ".or-wrap[data-theme=dark] .or-btn .or-dot{background:#06281B}" +
    "@media (prefers-reduced-motion:no-preference){.or-btn .or-dot{animation:or-pulse 1.6s infinite}@keyframes or-pulse{to{box-shadow:0 0 0 8px rgba(22,199,132,0)}}}" +
    ".or-status{border:1px solid var(--or-line);background:var(--or-bg);color:var(--or-ink);padding:12px 14px 10px;border-radius:12px;overflow:hidden;" +
      "opacity:0;transform:translateY(6px);max-height:0;padding-top:0;padding-bottom:0;border-width:0;transition:opacity 220ms var(--or-ease),transform 220ms var(--or-ease),max-height 300ms var(--or-ease),padding 220ms var(--or-ease)}" +
    ".or-status.on{opacity:1;transform:none;max-height:160px;padding:12px 14px 10px;border-width:1px}" +
    ".or-status b{font-weight:600}" +
    ".or-status .or-main{transition:opacity 160ms ease}" +
    ".or-rail{display:flex;gap:4px;margin-top:10px}.or-rail i{flex:1;height:3px;border-radius:999px;background:var(--or-line);transition:background 220ms ease}" +
    ".or-rail i.on{background:var(--or-hold)}.or-rail i.done{background:var(--or-ring)}" +
    ".or-status .or-step{color:var(--or-muted);font:500 11px/1 ui-monospace,Menlo,monospace;letter-spacing:.04em;margin-top:8px}" +
    ".or-mark{color:var(--or-muted);font-size:11.5px;display:flex;align-items:center;gap:7px}" +
    ".or-mark a{color:inherit;text-decoration:none;border-bottom:1px solid var(--or-line)}.or-mark .or-star{width:7px;height:7px;border-radius:50%;background:var(--or-ring);display:inline-block}" +
    "@media (prefers-reduced-motion:reduce){.or-status{transition:opacity 200ms ease}.or-btn{transition:none}}";
  var style = document.createElement("style"); style.textContent = css; document.head.appendChild(style);

  function fieldMatch(input, re) {
    var hay = [input.name, input.id, input.placeholder, input.getAttribute("autocomplete"), input.getAttribute("aria-label")].join(" ");
    if (re.test(hay)) return true;
    if (input.id) { var l = document.querySelector('label[for="' + input.id + '"]'); if (l && re.test(l.textContent)) return true; }
    return false;
  }
  function find(form, re, types) {
    var inputs = form.querySelectorAll("input, textarea");
    for (var i = 0; i < inputs.length; i++) {
      var el = inputs[i];
      if (types && types.indexOf(el.type) >= 0) return el;
      if (el.type === "hidden" || el.type === "submit") continue;
      if (fieldMatch(el, re)) return el;
    }
    return null;
  }
  function phoneField(form) { return find(form, PHONE_RE, ["tel"]); }

  function mount(form) {
    if (form.__outreach) return;
    var phone = phoneField(form);
    if (!phone) return;
    form.__outreach = true;
    var wrap = document.createElement("div"); wrap.className = "or-wrap"; wrap.setAttribute("data-theme", THEME);
    var status = document.createElement("div"); status.className = "or-status"; status.setAttribute("role", "status"); status.setAttribute("aria-live", "polite");
    var mark = document.createElement("div"); mark.className = "or-mark";
    mark.innerHTML = '<span class="or-star"></span><span>Instant callback by <a href="' + HOST + '/outreach/site" target="_blank" rel="noopener">Outreach</a>, an AI receptionist</span>';
    if (MODE !== "form") {
      var btn = document.createElement("button"); btn.type = "button"; btn.className = "or-btn";
      btn.innerHTML = '<span class="or-dot"></span>' + LABEL;
      btn.addEventListener("click", function () { submit(form, status, btn); });
      wrap.appendChild(btn);
    }
    wrap.appendChild(status); wrap.appendChild(mark);
    var submitEl = form.querySelector('[type="submit"], button:not([type])');
    if (submitEl && submitEl.parentNode) submitEl.parentNode.insertBefore(wrap, submitEl.nextSibling); else form.appendChild(wrap);
    if (MODE !== "button") form.addEventListener("submit", function () { submit(form, status, null); });
  }

  function val(el) { return el ? (el.value || "").trim() : ""; }
  function submit(form, status, btn) {
    var phone = val(phoneField(form));
    if (phone.replace(/\D/g, "").length < 7) { show(status, "Add your phone number and we'll call you right away.", ""); return; }
    var name = val(find(form, NAME_RE, null)), email = val(find(form, EMAIL_RE, ["email"])), msg = val(find(form, MSG_RE, null));
    var hp = form.querySelector('input[name="website"], input[name="_honey"]');
    var body = { key: KEY, name: name, phone: phone, email: email, message: msg, page: location.href.slice(0, 300), website: val(hp) };
    if (btn) btn.disabled = true;
    show(status, "<b>Got it.</b> Sending your details…", "RECEIVED");
    var req = fetch(HOST + "/v1/leads", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), keepalive: true });
    req.then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); }).then(function (res) {
      if (!res.ok) { emit(null, "error"); show(status, "<b>Hmm.</b> " + (res.j.detail || "Could not reach the receptionist."), "ERROR"); if (btn) btn.disabled = false; return; }
      var who = res.j.agent_name || "Our receptionist";
      emit(res.j.id, "received");
      show(status, "<b>" + who + " is texting you now</b> and will call in a moment. Keep your phone nearby.", "SMS_SENT");
      poll(res.j.id, status, who, 0);
    }).catch(function () { show(status, "<b>Network hiccup.</b> We saved your details and will follow up.", "RETRY"); if (btn) btn.disabled = false; });
  }
  var STEP_TEXT = { received: "Received", sms_sent: "Text sent", calling: "Calling you now", done: "Call complete", escalated: "A specialist will call you back", queued_second_call: "Second call queued", failed: "Could not place the call", call_ended: "Call ended" };
  function poll(id, status, who, n) {
    if (n > 60) return;
    setTimeout(function () {
      fetch(HOST + "/v1/leads/" + id).then(function (r) { return r.json(); }).then(function (l) {
        var step = STEP_TEXT[l.status] || l.status;
        emit(id, l.status);
        if (l.status === "calling") show(status, "<b>" + who + " is calling you now.</b> Pick up when your phone rings.", step.toUpperCase());
        else if (l.status === "done") show(status, "<b>Thanks for talking with " + who + ".</b> You'll get a confirmation text.", step.toUpperCase());
        else if (l.status === "escalated") show(status, "<b>A specialist will call you back today.</b> " + who + " passed your question along.", step.toUpperCase());
        else if (l.status === "failed") show(status, "<b>We couldn't place the call.</b> A team member will follow up.", step.toUpperCase());
        else show(status, null, step.toUpperCase());
        if (["done", "escalated", "failed"].indexOf(l.status) < 0) poll(id, status, who, n + 1);
      }).catch(function () { poll(id, status, who, n + 1); });
    }, 1500);
  }
  function emit(id, st) { try { document.dispatchEvent(new CustomEvent("outreach:status", { detail: { id: id, status: st } })); } catch (e) {} }
  var RAIL = ["RECEIVED", "SMS_SENT", "CALLING YOU NOW", "CALL COMPLETE"];
  function show(status, html, step) {
    var main = status.querySelector(".or-main"), rail = status.querySelector(".or-rail"), st = status.querySelector(".or-step");
    if (!main) { main = document.createElement("div"); main.className = "or-main"; status.appendChild(main); }
    if (!rail) { rail = document.createElement("div"); rail.className = "or-rail"; rail.innerHTML = "<i></i><i></i><i></i><i></i>"; status.appendChild(rail); }
    if (!st) { st = document.createElement("div"); st.className = "or-step"; status.appendChild(st); }
    if (html !== null) main.innerHTML = html;
    st.textContent = step ? step : "";
    var idx = RAIL.indexOf(step), seg = rail.children;
    var terminal = step === "CALL COMPLETE" || step === "A SPECIALIST WILL CALL YOU BACK";
    for (var i = 0; i < seg.length; i++) seg[i].className = terminal ? "done" : (i < idx ? "done" : (i === idx ? "on" : ""));
    status.setAttribute("data-step", (step || "").toLowerCase());
    if (!status.classList.contains("on")) requestAnimationFrame(function () { status.classList.add("on"); });
  }

  function scan() { var forms = document.querySelectorAll("form"); for (var i = 0; i < forms.length; i++) mount(forms[i]); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", scan); else scan();
  if (window.MutationObserver) new MutationObserver(function () { scan(); }).observe(document.documentElement, { childList: true, subtree: true });
  window.Outreach = { scan: scan, version: "1.0.0" };
})();
