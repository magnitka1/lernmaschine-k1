# Hinweise für die Arbeit an diesem Repo

## Aufbau
- `docs/index.html` Übersicht, liest `docs/catalog.json` (öffentlich, nur Titel).
- `docs/app.html?p=<id>` lädt `docs/packs/<id>.enc`, entschlüsselt es mit dem auf dem Gerät
  gespeicherten Schlüssel und schreibt die enthaltene, vollständige HTML-Seite per document.write.
  Davor wird `lib/inside.js` eingefügt (Sprachausgabe-Brücke für Android), dazu ein „‹ Übersicht“-Knopf.
- Pakete sind komplette, eigenständige HTML-Lernseiten (Daten inline, kein Passwort-Tor).
- Fortschritt speichert jede Lernseite selbst in localStorage, mit eindeutigem Präfix pro Lektion.

## Neue Lern-Einheit hinzufügen
1. Fertige Lernseite als einzelne HTML-Datei bauen und im Browser testen (außerhalb des Repos!).
   Klartext-Inhalte NIE ins Repo legen.
2. `node tools/pack.mjs <seite.html> <id> "<Titel>"`  (id: nur a-z, 0-9, Bindestrich, z. B. `lat-l11`)
3. Eintrag in `docs/catalog.json` ergänzen.
4. In `docs/sw.js` muss nichts geändert werden.
5. Committen und pushen. Die Seite ist nach 1–2 Minuten aktuell; die App lädt sie beim nächsten Öffnen.

Entschlüsseln ist mit dem Repo allein nicht möglich (nur öffentlicher Schlüssel). Zum Testen eines
Pakets braucht man den Geräte-Schlüssel des Eigentümers; ohne ihn die Seite vor dem Verschlüsseln testen.

## Regeln
- Keine Namen, Schulen oder sonstigen persönlichen Angaben ins Repo (es ist öffentlich).
- Android-Hülle (`android/`) nur ändern, wenn nötig: jede Änderung erfordert eine Neuinstallation.
  Die Start-Adresse und die Domain-Sperre stehen in `MainActivity.java`.
