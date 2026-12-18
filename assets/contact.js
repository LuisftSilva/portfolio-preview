"use strict";

const form = document.querySelector("#project-enquiry");

if (form) {
  const button = form.querySelector('button[type="submit"]');
  const live = document.querySelector("#form-result");
  const ui = form.dataset;
  let sending = false;

  function show(text, state) {
    live.textContent = text;
    live.dataset.state = state;
  }

  button.hidden = false;
  button.disabled = false;
  button.textContent = ui.directSend;
  const pending = document.querySelector(".form-pending");
  if (pending) pending.textContent = ui.directInfo;
  const privacy = form.querySelector("#form-privacy");
  if (privacy) privacy.firstChild.textContent = ui.directPrivacy + " ";

  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (sending || !form.reportValidity()) return;
    if (form.querySelector("#enquiry-check").value) return;

    sending = true;
    button.disabled = true;
    button.setAttribute("aria-busy", "true");
    button.textContent = ui.sending;

    try {
      const payload = Object.fromEntries(
        [...new FormData(form)].filter(([key]) =>
          ["name", "email", "company", "stage", "message", "_gotcha"].includes(key)
        )
      );
      const response = await fetch("https://forms.luisfts.com/api/contact", {
        method: "POST",
        mode: "cors",
        credentials: "omit",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(30000),
      });
      const result = await response.json();
      if (!response.ok || result.ok !== true) throw new Error("Contact delivery failed");

      form.reset();
      show(ui.directDone, "success");
    } catch {
      show(ui.directFailed, "error");
    } finally {
      button.disabled = false;
      button.removeAttribute("aria-busy");
      button.textContent = ui.directSend;
      sending = false;
    }
  });
}
