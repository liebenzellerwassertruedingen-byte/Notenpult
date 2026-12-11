# Notenpult

Noten- und Akkordblatt-App fürs iPad für die Lobpreisband.

- Lieder aus dem Gottesdienst-Ablauf in ChurchTools laden (inkl. Arrangement-Dateien: PDF, Bild, ChordPro)
- Blättern per Tippen (links/rechts), Wischen oder Bluetooth-Fußpedal (Pfeil-/Bild-Tasten)
- Notizen mit Apple Pencil oder Finger, pro Lied gespeichert
- Läuft offline, sobald ein Ablauf geladen ist

Installation: Adresse in Safari öffnen → Teilen → „Zum Home-Bildschirm“.

ChurchTools-Admin: Unter Systemeinstellungen → Integrationen → Cross-Origin Resource Sharing die Adresse dieser App erlauben.

## Sicherheit

- Im Code stehen keine Passwörter, Tokens oder Gemeindedaten.
- Der ChurchTools-Login-Token wird nur auf dem iPad gespeichert, verschlüsselt (AES-GCM) mit einem nicht auslesbaren Geräteschlüssel (WebCrypto, nicht exportierbar).
- Der Token wird nie in eine Adresse (URL) geschrieben und nur an die eingetragene ChurchTools-Adresse geschickt, ausschließlich über HTTPS.
- Passwörter werden nie gespeichert, nur einmalig zur Anmeldung an ChurchTools geschickt.
- Keine fremden Skripte oder Schriften: alles (auch die PDF-Anzeige pdf.js, Apache-2.0) wird von hier ausgeliefert. Eine strenge Content-Security-Policy verhindert das Nachladen fremden Codes.
- Antworten von ChurchTools werden nicht im Offline-Cache der App abgelegt; nur Notendateien werden für den Offline-Betrieb gespeichert.
