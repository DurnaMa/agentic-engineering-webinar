# 0009 - Betrieb: Caddy liefert Spiel und WebSocket auf einem Server

## Status
Akzeptiert

## Kontext
Epic 3c-2 bringt tres ins Internet: HTTPS, das Spiel selbst und den WebSocket des Spielservers
(ADR 0005) unter einer Subdomain, auf einem Hetzner-Server, eingerichtet nach Anleitung und ohne
Auto-Deploy (Spec 6, Beschlüsse 10, 12 und 13).

Optionen:

- **Frontend weiter auf einem Webspace, nur `/ws` auf Hetzner.** Dafür bräuchte es zwei Hosts,
  CORS/Origin für zwei Adressen und zwei Deploy-Wege.
- **nginx + certbot.** Funktioniert, aber Zertifikatserneuerung und Konfiguration sind mehr
  Handarbeit.
- **Caddy** liefert beides und holt bzw. erneuert Zertifikate selbst.

## Entscheidung
- **Caddy** als einziger öffentlicher Container (`deploy/`). Er liefert das gebaute Spiel aus
  (Multi-Stage-Image) und leitet `/ws` intern an den Spielserver weiter.
- Der Spielserver veröffentlicht keinen Port. Er vertraut `X-Forwarded-For` nur mit
  `TRUST_PROXY=1`. Caddy überschreibt den Header mit der echten Client-IP.
- **Eine Konfigurationsdatei** `deploy/.env` (chmod 600, nicht in Git und nicht im Build):
  - Die öffentlichen Werte gehen als Build-Argumente ins Frontend.
  - Der geheime Schlüssel geht nur als Umgebungsvariable an den Spielserver.
- **Sicherheits-Header** in Caddy:
  - Eine strenge Content-Security-Policy (nur eigene Skripte und Styles; Verbindungen nur zu sich
    selbst, zum eigenen WebSocket und zu Supabase).
  - Dazu HSTS, `nosniff`, `frame-ancestors 'none'` und eine Referrer-Policy.
- **Container gehärtet:**
  - read-only, `no-new-privileges`, `cap_drop: ALL`; Caddy bekommt nur `NET_BIND_SERVICE`.
  - Die Logs sind begrenzt.
- **Server:**
  - Die Hetzner-Cloud-Firewall (22/80/443) sitzt vor dem Server, damit Docker sie nicht umgehen kann.
  - SSH nur mit Schlüssel, kein Root-Login, automatische Sicherheitsupdates.

## Konsequenzen
- **Vorteile:**
  - Eine Adresse, ein `docker compose up`, und die Zertifikate erneuern sich selbst.
  - Das lokale Setup (`docker-compose.yml` im Projektordner, ohne Caddy) bleibt unverändert.
- **Neuer Build nötig:** Die Supabase-Werte stecken im gebauten Frontend. Ein Wechsel des
  Supabase-Projekts braucht einen neuen Build (`up -d --build`).
- **Strenge CSP:** Neue externe Dienste (Schriften, Analytics) müssen in der Content-Security-Policy
  freigegeben werden.
- **Einspielen beendet Runden:** Updates beenden laufende Tische (ADR 0005), also nicht mitten in
  einer Runde einspielen.
