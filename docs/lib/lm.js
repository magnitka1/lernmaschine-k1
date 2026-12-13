// Lernmaschine: Schlüssel speichern und Pakete entschlüsseln.
// Paketformat: {v:1, epk, iv, ct}  ECDH P-256 -> HKDF-SHA256 -> AES-256-GCM
(function () {
  "use strict";
  var KEY = "lm-key";
  var te = new TextEncoder();
  function b64(s) { return Uint8Array.from(atob(s), function (c) { return c.charCodeAt(0); }); }
  function b64u(s) { s = s.replace(/-/g, "+").replace(/_/g, "/"); while (s.length % 4) s += "="; return b64(s); }
  function u64(u) { var s = ""; for (var i = 0; i < u.length; i++) s += String.fromCharCode(u[i]); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
  function store(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {} }
  function load(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }

  // Akzeptiert den reinen Schlüssel oder den ganzen Einrichtungs-Link.
  function clean(text) {
    var m = String(text || "").match(/(?:#k=)?([A-Za-z0-9_-]{128})(?![A-Za-z0-9_-])/);
    return m ? m[1] : null;
  }

  async function privKey(k) {
    var raw = b64u(k);
    if (raw.length !== 96) throw new Error("Schlüssel hat die falsche Länge");
    return crypto.subtle.importKey("jwk", {
      kty: "EC", crv: "P-256", ext: true,
      d: u64(raw.slice(0, 32)), x: u64(raw.slice(32, 64)), y: u64(raw.slice(64))
    }, { name: "ECDH", namedCurve: "P-256" }, false, ["deriveBits"]);
  }

  async function decrypt(pack, k) {
    var priv = await privKey(k);
    var epkRaw = b64(pack.epk);
    var epk = await crypto.subtle.importKey("raw", epkRaw, { name: "ECDH", namedCurve: "P-256" }, false, []);
    var bits = await crypto.subtle.deriveBits({ name: "ECDH", public: epk }, priv, 256);
    var hk = await crypto.subtle.importKey("raw", bits, "HKDF", false, ["deriveKey"]);
    var aes = await crypto.subtle.deriveKey(
      { name: "HKDF", hash: "SHA-256", salt: epkRaw, info: te.encode("lernmaschine-v1") },
      hk, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
    var pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: b64(pack.iv) }, aes, b64(pack.ct));
    return JSON.parse(new TextDecoder().decode(pt));
  }

  async function fetchPack(id, base) {
    if (!/^[a-z0-9-]+$/.test(id)) throw new Error("Ungültiger Inhalt");
    var r = await fetch((base || "") + "packs/" + id + ".enc", { cache: "no-cache" });
    if (!r.ok) throw new Error("Inhalt nicht gefunden (" + r.status + ")");
    return r.json();
  }

  // Prüft einen Schlüssel am Prüfpaket und speichert ihn nur, wenn er passt.
  async function setKey(text, base) {
    var k = clean(text);
    if (!k) throw new Error("Das ist kein gültiger Schlüssel.");
    var probe = await decrypt(await fetchPack("check", base), k).catch(function () { return null; });
    if (!probe || probe.title !== "check") throw new Error("Dieser Schlüssel passt nicht.");
    store(KEY, k);
    return true;
  }

  window.LM = {
    key: function () { return load(KEY); },
    setKey: setKey,
    forget: function () { store(KEY, null); },
    clean: clean,
    open: async function (id, base) { return decrypt(await fetchPack(id, base), load(KEY)); },
    supported: !!(window.crypto && crypto.subtle && window.fetch)
  };

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("sw.js").catch(function () {});
    });
  }
})();
