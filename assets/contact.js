"use strict";

const form = document.querySelector("#project-enquiry");

if (form) {
  const button = form.querySelector('button[type="submit"]');
  const copy = form.querySelector(".copy-enquiry");
  const live = document.querySelector("#form-result");
  const emailFallback = form.querySelector(".email-fallback");
  const ui = form.dataset;
  const direct = ui.delivery === "verified";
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
  button.textContent = direct ? ui.directSend : ui.send;
  if (direct) {
    document.querySelector(".form-pending").textContent = ui.directInfo;
    document.querySelector("#form-privacy").firstChild.textContent = ui.directPrivacy + " ";
  }

  copy.addEventListener("click", async () => {
    if (!form.reportValidity()) return;
    try {
      await navigator.clipboard.writeText(draft());
      show(ui.copied, "success");
    } catch {
      show(ui.copyerror, "error");
    }
  });

  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (preparing || !form.reportValidity()) return;
    if (form.querySelector("#enquiry-check").value) return;

    preparing = true;
    button.disabled = true;
    button.textContent = ui.sending;
    const target = mailto();
    emailFallback.href = target;
    emailFallback.textContent = ui.openEmail;
    if (direct) {
      try {
        const payload = Object.fromEntries([...new FormData(form)].filter(([k]) => ["name","email","company","stage","message","_gotcha"].includes(k)));
        const res = await fetch("https://forms.luisfts.com/api/contact", {
          method: "POST",
          mode: "cors",
          credentials: "omit",
          headers: {"Content-Type":"application/json"},
          body: JSON.stringify(payload),
          signal: AbortSignal.timeout(12000),
        });
        if (!res.ok || (await res.json()).ok !== true) throw Error();
        form.reset();
        show(ui.directDone, "success");
      } catch {
        show(ui.directFailed, "error");
      } finally {
        button.disabled = false;
        button.textContent = ui.directSend;
        preparing = false;
      }
      return;
    }
    show(ui.prepared, "success");
    button.disabled = false;
    button.textContent = ui.send;
    preparing = false;

    window.location.href = target;
  });
}
