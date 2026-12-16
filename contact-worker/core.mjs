const API = "https://forms.luisfts.com";
const ORIGIN = "https://luisfts.com";
const MAX_BYTES = 16_384;
const STAGES = new Set(["", "investment", "startup", "upgrade", "software", "other"]);
const ADDRESS = /^[A-Za-z0-9._%+!-]+@[A-Za-z0-9](?:[A-Za-z0-9.-]*[A-Za-z0-9])?\.[A-Za-z]{2,63}$/;
const reply = (status, ok = false) => new Response(JSON.stringify({ok}), {status, headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store","x-content-type-options":"nosniff","access-control-allow-origin":ORIGIN,"vary":"Origin"}});
async function readJson(request) {
  const rd = request.body?.getReader();
  if (!rd) throw Error();
  let total = 0, text = "";
  const dec = new TextDecoder("utf-8", {fatal:true});
  for (;;) {
    const {value, done} = await rd.read();
    if (done) break;
    total += value.byteLength;
    if (total > MAX_BYTES) { await rd.cancel(); throw Error(); }
    text += dec.decode(value, {stream:true});
  }
  return JSON.parse(text + dec.decode());
}
function field(data, key, min, max, oneLine = true) {
  const raw = data[key] ?? "";
  if (typeof raw !== "string" || raw.length > max || (oneLine && /[\u0000-\u001f\u007f]/.test(raw))) throw Error();
  const value = raw.trim();
  if (value.length < min || value.includes("\u0000")) throw Error();
  return value;
}
export async function handle(request, env, send) {
  const u = new URL(request.url);
  if (u.origin !== API || u.pathname !== "/api/contact") return reply(404);
  if (!["POST","OPTIONS"].includes(request.method)) return reply(405);
  if (request.headers.get("origin") !== ORIGIN) return reply(403);
  if (request.method === "OPTIONS") {
    if (request.headers.get("access-control-request-method") !== "POST") return reply(405);
    return new Response(null, {status:204, headers:{"access-control-allow-origin":ORIGIN,"access-control-allow-methods":"POST","access-control-allow-headers":"content-type","access-control-max-age":"600","vary":"Origin, Access-Control-Request-Method, Access-Control-Request-Headers"}});
  }
  if (!/^application\/json\s*(;|$)/i.test(request.headers.get("content-type") ?? "")) return reply(415);
  if (Number(request.headers.get("content-length")) > MAX_BYTES) return reply(413);
  const ip = request.headers.get("cf-connecting-ip");
  if (!ip || !env.CONTACT_LIMITER || !env.MAILER || !ADDRESS.test(env.CONTACT_TO ?? "") || !/^[a-z0-9._+-]+@luisfts\.com$/i.test(env.CONTACT_FROM ?? "")) return reply(503);
  try {
    if (!(await env.CONTACT_LIMITER.limit({key:ip})).success) return reply(429);
  } catch { return reply(503); }
  let email, name, company, stage, message;
  try {
    const data = await readJson(request);
    if (!data || typeof data !== "object" || Array.isArray(data)) return reply(400);
    if (field(data,"_gotcha",0,200)) return reply(400);
    name = field(data,"name",1,100);
    email = field(data,"email",3,160);
    company = field(data,"company",0,140);
    stage = field(data,"stage",0,20);
    message = field(data,"message",12,2500,false);
    if (!ADDRESS.test(email) || !STAGES.has(stage)) return reply(400);
  } catch { return reply(400); }
  try {
    const plain = ["Novo contacto em luisfts.com","","Nome: "+name,"Email: "+email,"Empresa: "+company,"Área: "+stage,"",message].join("\n").replace(/\r\n|\r|\n/g,"\r\n");
    const raw = ["From: "+env.CONTACT_FROM,"To: "+env.CONTACT_TO,"Reply-To: "+email,"Subject: Novo pedido de contacto - luisfts.com","MIME-Version: 1.0","Content-Type: text/plain; charset=UTF-8","Content-Transfer-Encoding: base64","",""+btoa(String.fromCharCode(...new TextEncoder().encode(plain))).match(/.{1,76}/g).join("\r\n")].join("\r\n");
    await send(env.CONTACT_FROM,env.CONTACT_TO,raw);
    return reply(200,true);
  } catch { return reply(502); }
}
