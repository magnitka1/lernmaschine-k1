// Verschlüsselt eine fertige Lern-Seite (HTML) zu einem Paket für docs/packs/.
// Braucht nur den öffentlichen Schlüssel: Entschlüsseln geht hier nicht.
//
//   node tools/pack.mjs <eingabe.html> <paket-id> "<Titel>"
//   -> schreibt docs/packs/<paket-id>.enc
//
// Verfahren: ECDH P-256 (Einmal-Schlüssel) -> HKDF-SHA256 -> AES-256-GCM.
import { webcrypto as c } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const [, , src, id, title] = process.argv;
if (!src || !/^[a-z0-9-]+$/.test(id || "") || !title) {
  console.error('Aufruf: node tools/pack.mjs <eingabe.html> <paket-id> "<Titel>"');
  process.exit(1);
}

const pub = JSON.parse(fs.readFileSync(path.join(root, "tools/public-key.json"), "utf8"));
const alg = { name: "ECDH", namedCurve: "P-256" };
const recip = await c.subtle.importKey("jwk", { ...pub, ext: true }, alg, false, []);
const eph = await c.subtle.generateKey(alg, true, ["deriveBits"]);
const epk = new Uint8Array(await c.subtle.exportKey("raw", eph.publicKey));
const bits = await c.subtle.deriveBits({ name: "ECDH", public: recip }, eph.privateKey, 256);
const hk = await c.subtle.importKey("raw", bits, "HKDF", false, ["deriveKey"]);
const key = await c.subtle.deriveKey(
  { name: "HKDF", hash: "SHA-256", salt: epk, info: new TextEncoder().encode("lernmaschine-v1") },
  hk, { name: "AES-GCM", length: 256 }, false, ["encrypt"]);
const iv = c.getRandomValues(new Uint8Array(12));
const plain = new TextEncoder().encode(JSON.stringify({ v: 1, id, title, html: fs.readFileSync(src, "utf8") }));
const ct = new Uint8Array(await c.subtle.encrypt({ name: "AES-GCM", iv }, key, plain));
const b64 = (u) => Buffer.from(u).toString("base64");
const out = path.join(root, "docs/packs", id + ".enc");
fs.writeFileSync(out, JSON.stringify({ v: 1, epk: b64(epk), iv: b64(iv), ct: b64(ct) }));
console.log("geschrieben:", path.relative(root, out), ct.length, "Bytes");
