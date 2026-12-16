import { EmailMessage } from "cloudflare:email";
import { handle } from "./core.mjs";
export default { fetch(request, env) { return handle(request, env, (from, to, raw) => env.MAILER.send(new EmailMessage(from, to, raw))); } };
