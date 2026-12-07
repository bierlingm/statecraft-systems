(function () {
  var STORAGE_KEY = "fruitfulbeginnings-room-v2";
  var form = document.querySelector("#room-checklist");
  if (!form) return;

  var controls = [...form.querySelectorAll("input, textarea, select")];
  var progressText = document.querySelector("#progress-text");
  var progressBar = document.querySelector("#progress");
  var saveStatus = document.querySelector("#room-save");
  var copyBtn = document.querySelector("#copy-summary");
  var mailLink = document.querySelector("#email-summary");
  var copyStatus = document.querySelector("#copy-status");
  var previewWrap = document.querySelector("#summary-wrap");
  var previewBox = document.querySelector("#summary-text");

  function updateProgress() {
    var sections = [...form.querySelectorAll(".checklist-section")];
    var started = 0;
    sections.forEach(function (section) {
      var hasValue = [...section.querySelectorAll("input, textarea, select")].some(function (el) {
        return el.value.trim().length > 0;
      });
      var state = section.querySelector(".section-state");
      if (state) {
        state.textContent = hasValue ? "Started" : "Not started";
        state.classList.toggle("started", hasValue);
      }
      if (hasValue) started += 1;
    });
    if (progressText) progressText.textContent = started + " of " + sections.length + " sections started";
    if (progressBar) {
      progressBar.max = sections.length;
      progressBar.value = started;
    }
  }

  function buildSummary() {
    var lines = ["Fruitful Beginnings Childcare — Project Room Notes", ""];
    var any = false;
    var who = form.querySelector("[name=reviewer_name]");
    if (who && who.value.trim()) {
      lines.push("From: " + who.value.trim(), "");
    }
    form.querySelectorAll(".checklist-section").forEach(function (section) {
      var title = section.querySelector(".section-title")?.textContent.trim() || "Section";
      var rows = [];
      section.querySelectorAll("input, textarea, select").forEach(function (el) {
        var val = el.value.trim();
        if (!val) return;
        var label = el.labels && el.labels[0] ? el.labels[0].textContent.trim() : el.name;
        rows.push("- " + label + ": " + val);
      });
      if (rows.length) {
        any = true;
        lines.push(title);
        lines.push(...rows, "");
      }
    });
    if (!any) {
      return "No answers typed yet — fill in any section above and click Copy answers again.";
    }
    return lines.join("\n").trim();
  }

  function refreshMailto() {
    if (!mailLink) return;
    var text = buildSummary();
    var subject = encodeURIComponent("Fruitful Beginnings website details");
    var body = encodeURIComponent(text.slice(0, 1800));
    mailLink.href = "mailto:contact@statecraft.systems?subject=" + subject + "&body=" + body;
  }

  function save() {
    try {
      var data = {};
      controls.forEach(function (el) { data[el.name] = el.value; });
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      if (saveStatus) saveStatus.textContent = "Saved on this device.";
    } catch {
      if (saveStatus) saveStatus.textContent = "Device saving is unavailable — copy your summary before closing.";
    }
    updateProgress();
    refreshMailto();
  }

  try {
    var saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    controls.forEach(function (el) {
      if (typeof saved[el.name] === "string") el.value = saved[el.name];
    });
    if (Object.keys(saved).length && saveStatus) {
      saveStatus.textContent = "Saved answers restored on this device.";
    }
  } catch {
    /* ignore storage errors */
  }

  form.addEventListener("input", save);
  form.addEventListener("change", save);

  if (copyBtn) {
    copyBtn.addEventListener("click", async function () {
      var summary = buildSummary();
      if (previewBox && previewWrap) {
        previewBox.value = summary;
        previewWrap.hidden = false;
      }
      try {
        await navigator.clipboard.writeText(summary);
        if (copyStatus) copyStatus.textContent = "Copied! Paste into an email or text to Moritz.";
      } catch {
        if (previewBox) {
          previewBox.focus();
          previewBox.select();
        }
        if (copyStatus) copyStatus.textContent = "Summary shown below — select all and copy into your email or text.";
      }
    });
  }

  updateProgress();
  refreshMailto();
})();
