"use strict";

const form = document.querySelector("#project-enquiry");

if (form) {
  const button = form.querySelector('button[type="submit"]');
  const copy = form.querySelector(".copy-enquiry");
  const live = document.querySelector("#form-result");
  const emailFallback = form.querySelector(".email-fallback");
  const ui = form.dataset;
  let preparing = false;

  function show(text, state) {
    live.textContent = text;
    live.dataset.state = state;
  }

  function draft() {
    return [...form.querySelectorAll(".field input, .field select, .field textarea")]
      .filter(field => field.value.trim())
      .map(field => {
        const value = field.tagName === "SELECT"
          ? field.selectedOptions[0].textContent
          : field.value.trim();
        return `${field.labels[0].textContent}: ${value}`;
      })
      .join("\n\n");
  }

  function mailto() {
    const subject = encodeURIComponent(ui.subject);
    const body = encodeURIComponent(draft());
    return `mailto:contact@luisfts.com?subject=${subject}&body=${body}`;
  }

  button.hidden = false;
  button.disabled = false;
  copy.hidden = false;
  button.textContent = ui.send;

  copy.addEventListener("click", async () => {
    if (!form.reportValidity()) return;
    try {
      await navigator.clipboard.writeText(draft());
      show(ui.copied, "success");
    } catch {
      show(ui.copyerror, "error");
    }
  });

  form.addEventListener("submit", event => {
    event.preventDefault();
    if (preparing || !form.reportValidity()) return;
    if (form.querySelector("#enquiry-check").value) return;

    preparing = true;
    button.disabled = true;
    button.textContent = ui.sending;
    const target = mailto();
    emailFallback.href = target;
    emailFallback.textContent = ui.openEmail;
    show(ui.prepared, "success");
    button.disabled = false;
    button.textContent = ui.send;
    preparing = false;

    window.location.href = target;
  });
}
