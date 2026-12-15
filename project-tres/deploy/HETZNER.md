# tres online stellen: Hetzner-Server mit HTTPS (Epic 3c-2)

Am Ende läuft das Spiel unter `https://<deine-subdomain>`. Ein Server, zwei Container:

```
Browser ──HTTPS──▶ Caddy (Spiel + Zertifikat) ──/ws──▶ Spielserver ──▶ Supabase
```

- **Caddy** holt das HTTPS-Zertifikat automatisch bei Let's Encrypt, liefert das Spiel aus und leitet
  `/ws` an den Spielserver weiter.
- Der **Spielserver** ist von außen nicht erreichbar, nur über Caddy.
- Hintergründe: ADR 0005–0009.

Zeitbedarf: etwa 1 Stunde. Du brauchst einen Hetzner-Cloud-Account, Zugriff auf die DNS-Einstellungen
deiner Domain und dein Supabase-Projekt.

> Schritt 1–3 passieren auf **deinem Rechner** bzw. im Browser. Ab Schritt 4 tippst du alle Befehle
> auf dem **Server**, nachdem du dich mit `ssh` angemeldet hast.

## 1. SSH-Schlüssel (falls noch keiner da ist)

```bash
ssh-keygen -t ed25519 -C "hetzner-tres"
```

Enter für den Standardpfad und ein Passwort für den Schlüssel vergeben. Der öffentliche Teil liegt in
`~/.ssh/id_ed25519.pub`. Unter Windows funktioniert das in PowerShell genauso.

## 2. Server und Firewall bei Hetzner anlegen

1. In der [Hetzner Cloud Console](https://console.hetzner.cloud) ein Projekt öffnen und
   **Firewalls → Firewall erstellen**. Name: `tres`. Eingehende Regeln:

   | Protokoll | Port | Quelle | Wofür |
   | --- | --- | --- | --- |
   | TCP | 22 | Any IPv4, Any IPv6 | SSH |
   | TCP | 80 | Any IPv4, Any IPv6 | Zertifikat + Umleitung auf HTTPS |
   | TCP | 443 | Any IPv4, Any IPv6 | HTTPS |
   | UDP | 443 | Any IPv4, Any IPv6 | HTTP/3 (optional) |

   Alles andere bleibt zu. Diese Firewall sitzt **vor** dem Server, deshalb kann Docker sie nicht
   umgehen (bei `ufw` auf dem Server wäre das anders).
2. **Server erstellen:**
   - Standort Deutschland (Nürnberg oder Falkenstein), Image **Ubuntu 24.04**.
   - Kleinster Typ mit mindestens 4 GB RAM (z. B. CX22/CX23); der Build braucht etwas Speicher.
   - Unter **SSH-Keys** deinen öffentlichen Schlüssel einfügen.
   - Unter **Firewalls** `tres` auswählen.
3. Die **IPv4- und IPv6-Adresse** des Servers notieren.

## 3. Subdomain auf den Server zeigen lassen

Beim DNS-Anbieter deiner Domain für die Subdomain (z. B. `tres.example.org`) eintragen:

- `A`-Eintrag → IPv4 des Servers
- `AAAA`-Eintrag → IPv6 des Servers

Prüfen (kann ein paar Minuten dauern): `$ nslookup tres.example.org` zeigt die Server-IP.

## 4. Server absichern

Als root anmelden (nur dieses eine Mal):

```bash
ssh root@<server-ip>
```

**Eigenen Benutzer anlegen** und deinen Schlüssel übernehmen:

```bash
adduser tres
usermod -aG sudo tres
rsync --archive --chown=tres:tres ~/.ssh /home/tres
```

**SSH nur mit Schlüssel, kein Root-Login:**

```bash
cat > /etc/ssh/sshd_config.d/00-hardening.conf <<'CONF'
PermitRootLogin no
PasswordAuthentication no
KbdInteractiveAuthentication no
CONF
sshd -t && systemctl restart ssh
sshd -T | grep -Ei '^(permitrootlogin|passwordauthentication|kbdinteractiveauthentication) '
```

Die letzte Zeile muss dreimal `no` zeigen. Steht irgendwo `yes`, gewinnt eine andere Datei in
`/etc/ssh/sshd_config.d/`; dort den Eintrag auf `no` setzen und `systemctl restart ssh` wiederholen.

> **Wichtig:** Das Root-Fenster offen lassen und in einem **zweiten** Terminal `$ ssh tres@<server-ip>`
> testen (auf deinem Rechner). Erst wenn das klappt, das Root-Fenster schließen. Ab jetzt immer als
> `tres` anmelden.

**Automatische Sicherheitsupdates** (bei Ubuntu vorinstalliert, hier nur einschalten):

```bash
sudo apt update && sudo apt upgrade -y
sudo dpkg-reconfigure -plow unattended-upgrades     # „Ja“ wählen
sudo reboot                                         # falls ein neuer Kernel kam; danach neu anmelden
```

## 5. Docker installieren (offizielles Paket)

```bash
sudo apt install -y ca-certificates curl git
sudo install -m 0755 -d /etc/apt/keyrings
sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo "$VERSION_CODENAME") stable" | sudo tee /etc/apt/sources.list.d/docker.list
sudo apt update && sudo apt install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
sudo usermod -aG docker tres
```

Ab- und wieder anmelden, dann prüfen: `# docker compose version`.

Mitglieder der Gruppe `docker` haben praktisch Root-Rechte. Deshalb darf nur dein eigener Benutzer
darin sein.

## 6. Supabase vorbereiten

1. Im **SQL Editor** `supabase/001_accounts_and_stats.sql` und `002_multiplayer_stats.sql` ausführen,
   falls noch nicht geschehen.
2. **Authentication → URL Configuration:**
   - **Site URL** = `https://<deine-subdomain>`.
   - Bei **Redirect URLs** `https://<deine-subdomain>/**` hinzufügen.
   - Sonst führen die Links in Bestätigungs- und Passwort-Mails ins Leere.

## 7. Spiel holen, konfigurieren, starten

```bash
git clone https://github.com/<dein-account>/<dein-repo>.git   # Hinweis unten bei privatem Repo
cd <dein-repo>/project-tres/deploy
cp env.example .env
nano .env          # ausfüllen, siehe Kommentare in der Datei
chmod 600 .env
docker compose up -d --build
```

**Privates Repo?** GitHub fragt dann nach Benutzername und Passwort. Als Passwort ein
[Fine-grained Token](https://github.com/settings/personal-access-tokens) mit nur **Lesezugriff auf
Contents** für genau dieses Repo eingeben. Dein GitHub-Passwort funktioniert hier nicht.

Der erste Build dauert ein paar Minuten. Danach:

```bash
docker compose ps            # beide Container „running“, game-server „healthy“
docker compose logs -f caddy   # Caddy meldet „certificate obtained successfully“ (Strg+C beendet)
```

`deploy/.env` enthält den **geheimen Supabase-Schlüssel**. Die Datei ist von Git und Docker-Build
ausgeschlossen und darf den Server nie verlassen. Nicht in Chats, Screenshots oder Commits kopieren.

## 8. Ausprobieren

- [ ] `https://<deine-subdomain>` öffnet das Spiel mit Schloss-Symbol; `http://` leitet auf `https://`
      um.
- [ ] Registrieren bzw. anmelden klappt, die Bestätigungs-Mail führt zurück auf die Subdomain.
- [ ] „Mit Freunden spielen“ → „Tisch eröffnen“ → Link an ein zweites Gerät (z. B. Handy im
      Mobilfunk) schicken → beitreten → Runde spielen.
- [ ] Nach der Runde steht in „Mein Konto“ bei „Mehrspieler“ ein Spiel mehr.
- [ ] Optional: <https://securityheaders.com> mit deiner Adresse prüfen, Ziel ist Note A.

## Betrieb

**Neue Version einspielen** (laufende Tische enden dabei ohne Wertung, also nicht mitten in einer
Runde):

```bash
cd <dein-repo> && git pull
cd project-tres/deploy && docker compose up -d --build
```

**Monatlich:** Basis-Images mit Sicherheitsupdates neu bauen und alte Images löschen.

```bash
docker compose build --pull && docker compose up -d && docker image prune -f
```

**Logs:**

```bash
docker compose logs --tail 100 game-server
```

Die Logs werden automatisch auf je 3 × 10 MB begrenzt.

**Sicherung:** Nicht nötig. Accounts und Statistik liegen bei Supabase, Tische nur im Arbeitsspeicher.
Die Zertifikate stehen im Docker-Volume `caddy_data` und werden bei Verlust neu geholt.

## Wenn etwas nicht klappt

| Symptom | Ursache / Lösung |
| --- | --- |
| Caddy-Log: Zertifikat schlägt fehl | DNS zeigt noch nicht auf den Server, oder Port 80/443 fehlt in der Hetzner-Firewall. Prüfen, dann `docker compose restart caddy`. |
| `docker compose up` meldet „… fehlt in deploy/.env“ | Wert in `deploy/.env` ergänzen. |
| „Mit Freunden spielen“ fehlt | Nicht angemeldet. |
| Verbindung zum Tisch klappt nicht (Konsole: 403) | `TRES_DOMAIN` passt nicht exakt zur aufgerufenen Adresse (z. B. mit `www.`). |
| Mails verlinken auf `localhost` | Site URL in Supabase (Schritt 6) setzen. |
| Login per SSH geht nicht mehr | In der Hetzner Console **Rescue/Konsole** öffnen und `/etc/ssh/sshd_config.d/00-hardening.conf` prüfen. |
