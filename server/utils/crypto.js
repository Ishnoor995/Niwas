import crypto from 'node:crypto';

const DEFAULT_FALLBACK_SEED = 'niwas-dev-encryption-key-seed-change-in-prod';

function getEncryptionKey() {
  const secret =
    process.env.ENCRYPTION_KEY ||
    process.env.JWT_SECRET ||
    DEFAULT_FALLBACK_SEED;
  return crypto.scryptSync(secret, 'niwas-dpdp-salt-v1', 32);
}

const PREFIX = 'enc:v1:';

export function encryptText(plaintext) {
  if (plaintext === undefined || plaintext === null || plaintext === '') return plaintext;
  const text = String(plaintext);
  if (text.startsWith(PREFIX)) return text;

  const iv = crypto.randomBytes(12);
  const key = getEncryptionKey();
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${PREFIX}${iv.toString('hex')}:${tag.toString('hex')}:${encrypted.toString('hex')}`;
}

export function decryptText(ciphertext) {
  if (ciphertext === undefined || ciphertext === null || ciphertext === '') return ciphertext;
  const text = String(ciphertext);
  if (!text.startsWith(PREFIX)) return text;

  try {
    const [ivStr, tagStr, dataStr] = text.slice(PREFIX.length).split(':');
    const decipher = crypto.createDecipheriv(
      'aes-256-gcm',
      getEncryptionKey(),
      Buffer.from(ivStr, 'hex')
    );
    decipher.setAuthTag(Buffer.from(tagStr, 'hex'));
    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(dataStr, 'hex')),
      decipher.final(),
    ]);
    return decrypted.toString('utf8');
  } catch {
    return '[Encrypted record unavailable]';
  }
}

export function maskPhone(phone = '') {
  const clean = String(phone || '').trim();
  if (clean.length <= 4) return '••••';
  return `${clean.slice(0, 4)}••••${clean.slice(-2)}`;
}

export function computeSha256Hex(bufferOrString) {
  return crypto.createHash('sha256').update(bufferOrString).digest('hex');
}
