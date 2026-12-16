# Contact receiver (staged, not deployed)

Run `node contact-worker/core.test.mjs`. This validates the receiver with an injected transport; it does not prove delivery.

In the Cloudflare zone that serves luisfts.com, create a Worker using worker.mjs as the entry point, with the following bindings:

- `CONTACT_FROM`: approved sender address on luisfts.com. Use contact@luisfts.com only if Cloudflare accepts it for sending.
- `CONTACT_TO`: secret variable for the separately verified owner's email address (never put it in this repository or frontend).
- `MAILER`: send_email restricted to the same verified destination. Cloudflare's free verified-destination flow requires that recipient to be verified in Email Routing.
- `CONTACT_LIMITER`: Cloudflare Workers rate-limit binding, five requests per minute per IP, with a unique account namespace ID; the limit is approximate and per Cloudflare location.
- Add a route only for luisfts.com/api/contact; confirm the site's DNS record is proxied for the route, and verify homepage/SSL before and after touching any DNS. Do not change MX, disable the existing contact alias, or route the full site to the Worker.

Deployment checklist: verify malformed submission and an off-origin request are rejected; verify one uniquely tagged synthetic same-origin request is accepted and actually reaches the verified inbox. Only after both should the front end change to direct submit; keep copy-email fallback and update the privacy notice then. No automatic reply, no recipient override, no attachments and no payload logging in the Worker. Monitor abuse; add a challenge or stricter controls if needed.

Cloudflare docs: [destination addresses](https://developers.cloudflare.com/email-service/configuration/destination-addresses/), [binding](https://developers.cloudflare.com/email-service/configuration/send-bindings/), [rate limiting](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/).
