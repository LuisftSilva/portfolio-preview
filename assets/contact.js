"use strict";

const form = document.querySelector("#project-enquiry");
if (form) {
  const button = form.querySelector('button[type="submit"]');
  const copy = form.querySelector(".copy-enquiry");
  const live = document.querySelector("#form-result");
  const endpoint = form.getAttribute("action");
  const message = form.querySelector("textarea");
  const ui = form.dataset;
  let sending = false;
  function show(text, state) {
    live.textContent = text;
    live.dataset.state = state;
  }
  function draft() {
    return [...form.querySelectorAll("input:not([type=hidden]), select, textarea")]
      .filter(field => field.value.trim() && field.closest(".field"))
      .map(field => {
        const value = field.tagName === "SELECT" ? field.selectedOptions[0].textContent : field.value.trim();
        return `${field.labels[0].textContent}: ${value}`;
      }).join("\n\n");
  }
  copy.hidden = false;
  copy.addEventListener("click", async () => {
    if (!message.value.trim()) { message.reportValidity(); return; }
    try {
      await navigator.clipboard.writeText(draft());
      show(ui.copied, "success");
    } catch { show(ui.copyerror, "error"); message.focus(); }
  });

  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (!endpoint || sending || !form.reportValidity()) return;
    if (form.querySelector("#enquiry-check").value) return;
    const body = new FormData(form);
    for (const [k,v] of body) {
      if (typeof v === "string") body.set(k,v.trim());
    }
    if (!body.get("name") || String(body.get("message")).length < 12) {
      show(ui.failed, "error");
      return;
    }
    sending = true;
    button.disabled = true;
    button.textContent = ui.sending;
    live.textContent = "";
    form.setAttribute("aria-busy","true");
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    try {
      const response = await fetch(endpoint,{
        method:"POST",body,headers:{Accept:"application/json"},
        credentials:"omit",redirect:"error",signal:controller.signal
      });
      if (response.status === 429) { show(ui.rate,"error"); return; }
      if (!response.ok) throw Error("not accepted");
      const payload = await response.json();
      const confirmation = new URL(endpoint).hostname === "formspree.io"
        ? payload.ok === true : payload.success === true || payload.success === "true";
      if (!confirmation) throw Error("not confirmed");
      form.reset();
      show(ui.done,"success");
    } catch { show(ui.failed,"error"); }
    finally {
      clearTimeout(timeout);
      sending = false;
      button.disabled = false;
      button.textContent = ui.send;
      form.removeAttribute("aria-busy");
    }
  });
  if (endpoint) button.disabled = false;
}
