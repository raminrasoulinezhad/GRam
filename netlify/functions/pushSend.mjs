import crypto from 'node:crypto';

/** Same public key the installed app subscribes with. The private key is the host's secret. */
const PUBLIC_KEY =
  'BIUVH7FZPOojlu2Het618UdUDvbOC0bqwqwBzIkosyZiwZWFuVKp6VBAo-0E7fHpx0v44Z57IH7psqqqlpGiT54';

const SUBJECT = 'https://github.com/raminrasoulinezhad/GRam';

function signingKey(privateKey) {
  const pub = Buffer.from(PUBLIC_KEY, 'base64url');
  return crypto.createPrivateKey({
    key: {
      kty: 'EC',
      crv: 'P-256',
      d: privateKey,
      x: pub.subarray(1, 33).toString('base64url'),
      y: pub.subarray(33, 65).toString('base64url'),
    },
    format: 'jwk',
  });
}

function vapidAuthorization(audience, privateKey) {
  const header = Buffer.from(JSON.stringify({ typ: 'JWT', alg: 'ES256' })).toString('base64url');
  const payload = Buffer.from(
    JSON.stringify({
      aud: audience,
      exp: Math.floor(Date.now() / 1000) + 12 * 60 * 60,
      sub: SUBJECT,
    }),
  ).toString('base64url');
  const unsigned = `${header}.${payload}`;
  const signature = crypto.sign('sha256', Buffer.from(unsigned), {
    key: signingKey(privateKey),
    dsaEncoding: 'ieee-p1363',
  });
  return `vapid t=${unsigned}.${signature.toString('base64url')}, k=${PUBLIC_KEY}`;
}

/**
 * Forwards one row to the phone's push service.
 *
 * `payload` arrives already encrypted by the phone (base64url), so the site only signs the
 * request. Returns the HTTP status. 404 and 410 mean the phone has dropped the subscription.
 */
export async function sendWalkPush(endpoint, payload) {
  const privateKey = (process.env.WALK_VAPID_PRIVATE_KEY || '').trim();
  if (!privateKey) return 503;
  if (!endpoint || !payload) return 400;
  const body = Buffer.from(payload, 'base64url');
  const audience = new URL(endpoint).origin;
  // No Topic header. Apple treats that as a collapse id, and the next row then replaces
  // the previous one without a new banner.
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/octet-stream',
      'Content-Encoding': 'aes128gcm',
      'Content-Length': String(body.length),
      TTL: '300',
      Urgency: 'high',
      Authorization: vapidAuthorization(audience, privateKey),
    },
    body,
  });
  return response.status;
}
