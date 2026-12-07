const ENDPOINT = "/api/fruitfulbeginnings/submit";
const STATUS = "/api/fruitfulbeginnings/status";
const PREVIEW_MESSAGE =
  "Preview mode: this note was not sent yet because the inbox is still being connected. Please try again soon.";

function setStatus(el, kind, message) {
  if (!el) return;
  el.className = "form-status" + (kind ? ` is-${kind}` : "");
  el.textContent = message;
  if (kind && kind !== "sending") {
    el.tabIndex = -1;
    el.focus();
  }
}

let workerReady = null;
const previewCaption = document.getElementById("preview-caption");

async function checkStatus() {
  try {
    const response = await fetch(STATUS, { headers: { Accept: "application/json" } });
    if (!response.ok) {
      workerReady = false;
    } else {
      const ct = response.headers.get("content-type") || "";
      if (!ct.includes("application/json")) {
        workerReady = false;
      } else {
        const data = await response.json();
        workerReady = Boolean(data && data.ready);
      }
    }
  } catch {
    workerReady = false;
  }
  if (previewCaption) {
    previewCaption.hidden = workerReady === true;
  }
}

const form = document.querySelector("form[data-mail]");
if (form) {
  const phoneInput = document.getElementById("d-phone");
  const emailInput = document.getElementById("d-email");
  const phoneOpt = document.getElementById("phone-opt");
  const emailOpt = document.getElementById("email-opt");
  const contactRadios = form.querySelectorAll('input[name="preferred_contact"]');
  const wcccSelect = document.getElementById("d-wccc");
  const wcccLive = document.getElementById("wccc-live");
  const topicHidden = document.getElementById("topic-hidden");
  const status = form.querySelector(".form-status");

  function syncContactMode() {
    if (!phoneInput || !emailInput) return;
    const checked = form.querySelector('input[name="preferred_contact"]:checked');
    const useEmail = Boolean(checked && checked.value === "email");
    phoneInput.setCustomValidity("");
    phoneInput.required = !useEmail;
    emailInput.required = useEmail;
    if (phoneOpt) phoneOpt.textContent = useEmail ? "(optional)" : "";
    if (emailOpt) emailOpt.textContent = useEmail ? "" : "(optional)";
  }

  function syncWccc() {
    if (!wcccSelect || !wcccLive) return;
    const wantsWccc = wcccSelect.value === "yes" || wcccSelect.value === "learn-more";
    if (topicHidden) {
      topicHidden.value = wantsWccc ? "assistance" : "pre_opening_list";
    }
    if (wantsWccc) {
      if (!wcccLive.querySelector(".wccc-helper")) {
        wcccLive.innerHTML =
          '<div class="wccc-helper">Need WCCC eligibility answers right away? Call Washington\u2019s Child Care Subsidy line at <a class="phone-link" href="tel:+18446268687">1-844-626-8687</a> (English &amp; Espa\u00f1ol).</div>';
      }
    } else {
      wcccLive.innerHTML = "";
    }
  }

  if (phoneInput) {
    phoneInput.addEventListener("input", () => phoneInput.setCustomValidity(""));
  }
  contactRadios.forEach((r) => r.addEventListener("change", syncContactMode));
  if (wcccSelect) wcccSelect.addEventListener("change", syncWccc);
  window.addEventListener("pageshow", () => {
    syncContactMode();
    syncWccc();
  });

  syncContactMode();
  syncWccc();

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (phoneInput) {
      phoneInput.setCustomValidity("");
      const val = phoneInput.value.trim();
      if (val) {
        const digits = val.replace(/\D/g, "");
        if (digits.length < 10 || digits.length > 15) {
          phoneInput.setCustomValidity("Please enter a valid 10-digit phone number.");
        }
      }
    }
    if (!form.reportValidity()) return;

    const button = form.querySelector("[type=submit]");
    button.disabled = true;
    setStatus(status, "sending", "Sending\u2026");

    try {
      const response = await fetch(ENDPOINT, {
        method: "POST",
        headers: { Accept: "application/json" },
        body: new FormData(form),
      });

      const ct = response.headers.get("content-type") || "";
      if (!ct.includes("application/json")) {
        setStatus(status, "preview", PREVIEW_MESSAGE);
        return;
      }

      const data = await response.json().catch(() => ({}));
      if (data.setup) {
        setStatus(status, "preview", data.message || PREVIEW_MESSAGE);
        return;
      }
      if (response.ok && data.ok) {
        form.reset();
        syncContactMode();
        syncWccc();
        setStatus(
          status,
          "success",
          data.message || "Thank you. Your note is in — we will follow up personally within a day or two."
        );
        return;
      }
      setStatus(status, "error", data.message || "Please check the fields above and try again.");
    } catch {
      if (workerReady === false) {
        setStatus(status, "preview", PREVIEW_MESSAGE);
      } else {
        setStatus(
          status,
          "error",
          "This could not be sent right now. Your note is still here\u2014please try again."
        );
      }
    } finally {
      button.disabled = false;
    }
  });
}

checkStatus();
