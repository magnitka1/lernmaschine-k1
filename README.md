# Lernmaschine

Kleine Lern-App: eine Übersichtsseite mit Fächern, dahinter einzelne Lern-Einheiten
(Vokabeln, Formen, Lückensätze …). Läuft im Browser und als Android-App.

- `docs/` – die Web-Seite (GitHub Pages). Lerninhalte liegen nur verschlüsselt in `docs/packs/`.
- `android/` – Android-Hülle: zeigt nur diese Seite an, alle anderen Adressen sind gesperrt.
- `tools/` – Werkzeug zum Verschlüsseln neuer Inhalte mit dem öffentlichen Schlüssel.

Verschlüsselung: ECDH P-256 → HKDF-SHA256 → AES-256-GCM. Im Repo liegt nur der
öffentliche Schlüssel; der private Schlüssel ist nur auf den eingerichteten Geräten.
