import vm from "node:vm"; import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const JS = readFileSync(new URL("../assets/contact.js",import.meta.url),"utf8");
for (const mode of ["disabled","ok","error","badjson"]) {
 const ui={delivery: mode==="disabled"?"fallback":"verified",send:"fallback",prepared:"draft",directSend:"send",directDone:"accepted",directFailed:"failed"};
 const button={},live={dataset:{}},copy={addEventListener(){}},fallback={},window={location:{}};
 let runner,called=0,reset=0;
 const form={dataset:ui,querySelector(q){return q.startsWith("button")?button:q===".copy-enquiry"?copy:q===".email-fallback"?fallback:{value:""}},querySelectorAll(){return []},reportValidity(){return true},reset(){reset++},addEventListener(_,fn){runner=fn}};
 const document={querySelector(q){return q==="#project-enquiry"?form:q==="#form-result"?live:{firstChild:{}}}};
 vm.runInNewContext(JS,{window,document,FormData:class {constructor(){return [["name","example"],["forbidden","ignored"]]}},AbortSignal,fetch:async(url,item)=>{called++;assert.equal(url,"https://forms.luisfts.com/api/contact");assert.equal(item.mode,"cors");assert.equal(item.credentials,"omit");assert.equal(item.body,'{"name":"example"}');return {ok:mode!=="error",json:async()=>({ok:mode!=="badjson"})}}});
 await runner({preventDefault(){}});
 assert.equal(button.disabled,false);
 assert.equal(called,mode==="disabled"?0:1);
 assert.equal(reset,mode==="ok"?1:0);
 assert.equal(live.textContent,mode==="disabled"?"draft":mode==="ok"?"accepted":"failed");
 assert.match(fallback.href,/^mailto:contact@luisfts\.com/);
 assert.equal(Boolean(window.location.href),mode==="disabled");
}
console.log("4 browser-flow harness scenarios passed");
