import vm from "node:vm";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const JS = readFileSync(new URL("../assets/contact.js", import.meta.url), "utf8");

for (const mode of ["ok", "http-error", "bad-json", "transport-error", "legacy-safari"]) {
  const ui = {
    directSend: "send",
    directInfo: "info",
    directPrivacy: "privacy",
    sending: "sending",
    directDone: "sent",
    directFailed: "failed",
  };
  const button = {
    disabled: true,
    hidden: true,
    textContent: "",
    setAttribute() {},
    removeAttribute() {},
  };
  const live = { dataset: {}, textContent: "" };
  const privacy = { firstChild: { textContent: "" } };
  const fields = {
    name: { name: "name", value: "Example", type: "text" },
    email: { name: "email", value: "sender@example.com", type: "email" },
    company: { name: "company", value: "", type: "text" },
    stage: { name: "stage", value: "software", type: "select-one" },
    message: { name: "message", value: "A message long enough.", type: "textarea" },
    _gotcha: { name: "_gotcha", value: "", type: "text" },
    _subject: { name: "_subject", value: "must-not-send", type: "hidden" },
  };
  const formElements = [
    fields.name, fields.email, fields.company, fields.stage,
    fields.message, fields._gotcha, fields._subject,
  ];
  let runner;
  let called = 0;
  let reset = 0;
  let scheduled = 0;
  let cleared = 0;

  const form = {
    dataset: ui,
    elements: formElements,
    querySelector(selector) {
      if (selector.startsWith("button")) return button;
      if (selector === "#enquiry-check") return fields._gotcha;
      if (selector === "#form-privacy") return privacy;
      return null;
    },
    checkValidity() { return true; },
    reset() { reset++; },
    addEventListener(_, fn) { runner = fn; },
  };
  const pending = { textContent: "" };
  const document = {
    querySelector(selector) {
      if (selector === "#project-enquiry") return form;
      if (selector === "#form-result") return live;
      if (selector === ".form-pending") return pending;
      return null;
    },
  };
  const window = {
    setTimeout(fn, ms) { scheduled++; assert.equal(ms, 30000); return 17; },
    clearTimeout(id) { cleared++; assert.equal(id, 17); },
  };

  class MockAbortController {
    constructor() { this.signal = { aborted: false }; }
    abort() { this.signal.aborted = true; }
  }

  const context = {
    window,
    document,
    fetch: async (url, request) => {
      called++;
      assert.equal(url, "https://forms.luisfts.com/api/contact");
      assert.equal(request.method, "POST");
      assert.equal(request.mode, "cors");
      assert.equal(request.credentials, "omit");
      assert.equal(
        request.body,
        '{"name":"Example","email":"sender@example.com","company":"","stage":"software","message":"A message long enough.","_gotcha":""}',
      );
      assert.equal(request.body.includes("_subject"), false);
      if (mode === "legacy-safari") assert.equal("signal" in request, false);
      else assert.equal(Boolean(request.signal), true);
      if (mode === "transport-error") throw new Error("network");
      return {
        ok: mode !== "http-error",
        json: async () => ({ ok: mode !== "bad-json" }),
      };
    },
  };
  if (mode !== "legacy-safari") context.AbortController = MockAbortController;

  vm.runInNewContext(JS, context);
  await runner({ preventDefault() {} });

  assert.equal(button.disabled, false);
  assert.equal(button.hidden, false);
  assert.equal(called, 1);
  assert.equal(reset, mode === "ok" || mode === "legacy-safari" ? 1 : 0);
  assert.equal(live.textContent, mode === "ok" || mode === "legacy-safari" ? "sent" : "failed");
  assert.equal(scheduled, mode === "legacy-safari" ? 0 : 1);
  assert.equal(cleared, mode === "legacy-safari" ? 0 : 1);
}

console.log("Contact form compatibility scenarios passed");
