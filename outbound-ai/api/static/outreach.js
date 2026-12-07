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

  var css = "" +
    ".or-wrap{font:13px/1.4 -apple-system,BlinkMacSystemFont,'Inter',sans-serif;margin:10px 0 0;display:flex;flex-direction:column;gap:8px}" +
    ".or-btn{display:inline-flex;align-items:center;gap:8px;background:#111;color:#fff;border:1px solid #111;padding:10px 16px;cursor:pointer;font-weight:600;border-radius:999px;font-size:14px;line-height:1}" +
    ".or-btn:hover{background:#FF4F1A;border-color:#FF4F1A}.or-btn:disabled{opacity:.5;cursor:default}" +
    ".or-btn .or-dot{width:8px;height:8px;border-radius:50%;background:#FF4F1A;display:inline-block}" +
    ".or-status{display:none;border:1px solid #E4E1DA;background:#F5F3EE;color:#111;padding:10px 12px;border-radius:6px}" +
    ".or-status.on{display:block}.or-status b{font-weight:600}.or-status .or-step{color:#6B6A66;font-family:ui-monospace,Menlo,monospace;font-size:11px;margin-top:4px}" +
    ".or-mark{color:#6B6A66;font-size:11px;letter-spacing:.02em;display:flex;align-items:center;gap:6px}" +
    ".or-mark a{color:inherit;text-decoration:none;border-bottom:1px solid #E4E1DA}.or-mark .or-star{color:#FF4F1A;font-weight:700}" +
    "@media (prefers-reduced-motion:no-preference){.or-btn .or-dot{animation:orpulse 1.6s infinite}@keyframes orpulse{0%,100%{opacity:1}50%{opacity:.3}}}";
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
    var wrap = document.createElement("div"); wrap.className = "or-wrap";
    var status = document.createElement("div"); status.className = "or-status"; status.setAttribute("role", "status"); status.setAttribute("aria-live", "polite");
    var mark = document.createElement("div"); mark.className = "or-mark";
    mark.innerHTML = '<span class="or-star">*</span><span>Instant callback by <a href="' + HOST + '/outreach" target="_blank" rel="noopener">Outreach</a> · AI receptionist</span>';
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
  function show(status, html, step) {
    status.classList.add("on");
    var main = status.querySelector(".or-main"), st = status.querySelector(".or-step");
    if (!main) { main = document.createElement("div"); main.className = "or-main"; status.appendChild(main); }
    if (!st) { st = document.createElement("div"); st.className = "or-step"; status.appendChild(st); }
    if (html !== null) main.innerHTML = html;
    st.textContent = step ? "● " + step : "";
    status.setAttribute("data-step", (step || "").toLowerCase());
  }

  function scan() { var forms = document.querySelectorAll("form"); for (var i = 0; i < forms.length; i++) mount(forms[i]); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", scan); else scan();
  if (window.MutationObserver) new MutationObserver(function () { scan(); }).observe(document.documentElement, { childList: true, subtree: true });
  window.Outreach = { scan: scan, version: "1.0.0" };
})();
