import nodeCrypto from 'node:crypto';
// http_ece is the reference implementation the site used to encrypt with; here it checks our output.
// eslint-disable-next-line @typescript-eslint/no-var-requires
const ece = require('http_ece');
import { bytesToBase64Url, encryptPushPayload } from '@/lib/pushCrypto';

it('produces a message the phone can open with its own keys', async () => {
  const phone = nodeCrypto.createECDH('prime256v1');
  phone.generateKeys();
  const auth = nodeCrypto.randomBytes(16);

  const message = '{"web_push":8030,"notification":{"title":"Weird walking","body":"Set incline to 4"}}';
  const body = await encryptPushPayload(
    message,
    bytesToBase64Url(new Uint8Array(phone.getPublicKey())),
    bytesToBase64Url(new Uint8Array(auth)),
  );

  const opened = ece.decrypt(Buffer.from(body), {
    version: 'aes128gcm',
    privateKey: phone,
    authSecret: auth.toString('base64url'),
  });
  expect(opened.toString('utf8')).toBe(message);
});
