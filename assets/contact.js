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

  function buildPayload() {
    const allowed = ["name", "email", "company", "stage", "message", "_gotcha"];
    const payload = {};
    const elements = form.elements;

    for (let i = 0; i < elements.length; i++) {
      const field = elements[i];
      if (!field || !field.name || allowed.indexOf(field.name) === -1) continue;
      if ((field.type === "checkbox" || field.type === "radio") && !field.checked) continue;
      payload[field.name] = field.value;
    }

    return payload;
  }

  function failureMessage(error) {
    const status = error && typeof error.status === "number" ? error.status : 0;
    if (status === 400) return ui.directInvalid || ui.directFailed;
    if (status === 429) return ui.directRateLimited || ui.directFailed;
    if (status === 408 || status === 502 || status === 503 || status >= 500) {
      return ui.directUnavailable || ui.directFailed;
    }
    return ui.directNetworkFailed || ui.directFailed;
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
    if (sending) return;

    if (typeof form.checkValidity === "function" && !form.checkValidity()) {
      if (typeof form.reportValidity === "function") form.reportValidity();
      return;
    }
    if (form.querySelector("#enquiry-check").value) return;

    sending = true;
    button.disabled = true;
    button.setAttribute("aria-busy", "true");
    button.textContent = ui.sending;

    let controller = null;
    let timeoutId = null;

    try {
      const payload = buildPayload();
      const request = {
        method: "POST",
        mode: "cors",
        credentials: "omit",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      };

      if (typeof AbortController === "function") {
        controller = new AbortController();
        request.signal = controller.signal;
        timeoutId = window.setTimeout(function () {
          controller.abort();
        }, 30000);
      }

      const response = await fetch("https://forms.luisfts.com/api/contact", request);
      if (!response.ok) {
        const error = new Error("Contact delivery failed");
        error.status = response.status;
        throw error;
      }
      const result = await response.json();
      if (!result || result.ok !== true) throw new Error("Contact delivery failed");

      form.reset();
      show(ui.directDone, "success");
    } catch (error) {
      show(failureMessage(error), "error");
    } finally {
      if (timeoutId !== null) window.clearTimeout(timeoutId);
      button.disabled = false;
      button.removeAttribute("aria-busy");
      button.textContent = ui.directSend;
      sending = false;
    }
  });
}
