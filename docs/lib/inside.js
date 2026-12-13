// Läuft in jeder entschlüsselten Lern-Seite, bevor deren eigener Code startet.
// In der Android-App gibt es keine Browser-Sprachausgabe: dort leiten wir
// speechSynthesis auf die Android-Sprachausgabe (window.LMNative) um.
(function () {
  "use strict";
  var N = window.LMNative;
  if (!N || typeof N.speak !== "function") return;
  function Utt(text) { this.text = String(text || ""); this.lang = ""; this.rate = 1; this.voice = null; }
  var voices = [{ name: "Android", lang: "en-GB", default: true, localService: true, voiceURI: "android" }];
  var shim = {
    speaking: false, pending: false, paused: false, onvoiceschanged: null,
    getVoices: function () { return voices; },
    speak: function (u) {
      var lang = u.lang || (u.voice && u.voice.lang) || "de-DE";
      try { N.speak(u.text, lang, Number(u.rate) || 1); } catch (e) {}
    },
    cancel: function () { try { N.stop(); } catch (e) {} },
    pause: function () {}, resume: function () {},
    addEventListener: function () {}, removeEventListener: function () {}
  };
  try { Object.defineProperty(window, "speechSynthesis", { value: shim, configurable: true }); } catch (e) { window.speechSynthesis = shim; }
  window.SpeechSynthesisUtterance = Utt;
})();
