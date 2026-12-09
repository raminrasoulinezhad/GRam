import crypto from 'node:crypto';
import { PUBLIC_KEY } from './pushSend.mjs';

/**
 * Whether the site can send walk rows: is the private key set, and is it the other half of
 * the public key the app subscribes with. Answers yes or no only, never the key itself.
 */
export default async () => {
  const privateKey = (process.env.WALK_VAPID_PRIVATE_KEY || '').trim();
  let keyMatches = false;
  if (privateKey) {
    try {
      const ecdh = crypto.createECDH('prime256v1');
      ecdh.setPrivateKey(Buffer.from(privateKey, 'base64url'));
      keyMatches = ecdh.getPublicKey().toString('base64url') === PUBLIC_KEY;
    } catch {
      keyMatches = false;
    }
  }
  return Response.json(
    { configured: privateKey !== '', keyMatches },
    { headers: { 'cache-control': 'no-store' } },
  );
};
