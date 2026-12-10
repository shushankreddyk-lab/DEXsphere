/**
 * DEXSPHERE Client-Side E2EE Vault (Web Crypto API AES-GCM 256-bit)
 * Sensitive student contact details are encrypted in-browser before transmission.
 * Neither network intermediaries nor database admins can read plaintext secrets.
 */

const PBKDF2_ITERATIONS = 100000;
const SALT_PREFIX = 'DEXSPHERE-E2EE-V1:';

function toBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function fromBase64(base64) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Derive a 256-bit AES-GCM key from the user's passphrase + email salt via PBKDF2-SHA256.
 */
export async function deriveVaultKey(passphrase, userEmail) {
  const enc = new TextEncoder();
  const keyMaterial = await window.crypto.subtle.importKey(
    'raw',
    enc.encode(passphrase),
    { name: 'PBKDF2' },
    false,
    ['deriveKey']
  );

  return window.crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: enc.encode(SALT_PREFIX + userEmail.toLowerCase()),
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

/**
 * Encrypt plaintext contact string with a fresh 96-bit (12-byte) IV.
 * Returns { iv: base64, ciphertext: base64 }.
 */
export async function encryptContact(plaintext, passphrase, userEmail) {
  const iv = window.crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveVaultKey(passphrase, userEmail);
  const encoded = new TextEncoder().encode(plaintext);

  const cipherBuffer = await window.crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    encoded
  );

  return {
    iv: toBase64(iv),
    ciphertext: toBase64(cipherBuffer),
  };
}

/**
 * Decrypt Base64 ciphertext using stored Base64 IV and user passphrase.
 */
export async function decryptContact(ivBase64, cipherBase64, passphrase, userEmail) {
  const iv = fromBase64(ivBase64);
  const ciphertext = fromBase64(cipherBase64);
  const key = await deriveVaultKey(passphrase, userEmail);

  const plainBuffer = await window.crypto.subtle.decrypt(
    { name: 'AES-GCM', iv },
    key,
    ciphertext
  );

  return new TextDecoder().decode(plainBuffer);
}
