---
title: Roadmap
sidebar_label: Roadmap
description: What exists, what is next, and what is deliberately out of scope.
---

# Roadmap

Dates are not promises; the ordering is what the design already supports cheaply.
The repository's [docs/ROADMAP.md](https://github.com/j000k3r/probeglass/blob/main/docs/ROADMAP.md)
is the source of truth — this page mirrors it. What people ask for and how many want
it is on the [live roadmap](https://probeglass.dev/roadmap.html#vote),
where a 👍 on an issue is a vote.

## Done — through 0.2.x

- HTTP, TCP (with TLS and send/expect), ICMP ping, and DNS sensors, each validated
  before it is saved.
- Dashboard with live status over SSE, response-time charts, uptime bars, sparklines,
  incident timeline, search, grouping, and tags.
- Three-tier history: raw for 7 days, hourly for 90 days, daily forever, with exactly
  one resolution answering any range.
- Incident lifecycle with retries before an incident opens, reminder intervals while
  it stays open, and recovery alerts.
- Seven alert channels: Telegram, Discord, Matrix, ntfy, Gotify, Slack, and signed
  generic webhooks, with custom message templates.
- First-run setup, bcrypt passwords, hardened session cookies, API key, and cross-site
  protection for cookie-authenticated writes.
- Sensors and channels declared in YAML, re-applied on every start.
- Multi-arch container image (amd64, arm64, armv7), CI with race tests, lint, and a
  test suite across store, config, probe engines, notifications and the API. The
  image is the only thing that ships; the cross-compiled archives for darwin,
  windows and freebsd that 0.1.0 also published were removed in 0.2.0 — they
  promised a way to run this that nothing documented.

- `probeglass doctor` — one command that reports what is wrong with an installation
  and changes nothing: the configuration, the data directory, the database's size,
  integrity and schema, whether the stored sensors and channels still validate, and
  whether the daemon is answering. Built for the container, where there is no shell to
  fall back on. It replaces the `probeglass config check` this page used to promise.
  The same report is available from Settings → Diagnostics in the dashboard.
- Every failing request now leaves a log line with its cause. A `5xx` is logged once,
  at `error`, with the message the client was given and the error it was not.
- **Acknowledging an incident** — silence one outage, with a note, without stopping the
  probe or the history. Reminders stop; the first `down` alert and the recovery alert do
  not. Pausing a sensor stays a different thing.
- **A simple and an advanced interface**, chosen during setup and switchable in
  Settings. Simple hides areas and folds fields; it never disables anything.
- **Field help as `?` popovers** instead of paragraphs under the forms.
- **A password strength indicator** at setup and at password change — advisory only;
  the server's minimum stays at eight characters.
- **Four example sensors** on a fresh installation, attached to no channel and carrying
  a week of invented five-minute history — including a closed outage and one sensor
  reading **Flaky** — so the first dashboard is neither an empty grid nor a wall of grey.
- **Accounts with roles.** A fresh installation asks for a username and a password,
  and that first account is an administrator. Everyone else is added under
  Settings → Users as an **operator** or a **viewer**. A viewer reads everything and
  changes nothing; an operator adds acknowledging, running a check on demand and
  pausing a sensor; an administrator adds sensors, channels, the API key and the user
  list. Role changes, disabled accounts and deleted accounts take effect on the next
  request.
- **Two-factor authentication**, per account: a QR code the server draws, six digits,
  thirty seconds, and eight one-time recovery codes shown exactly once. A code that has
  already been used is refused.
- **Settings per account.** Theme, accent, density, layout, language, interface mode and
  tour progress follow the person rather than the installation.
- **One-click removal of the sample data**, which is marked as sample data where it is
  created so that the button can be honest about what it will delete. Example sensors
  carry a badge on their card, and the same panel offers to load them back — with
  invented history — once they are gone.
- **TLS certificate sensors.** A host or `host:port` and nothing else, with the
  certificate as the subject rather than a side effect of an HTTP request. It reports
  the days left and separates the three certificate problems: a name that does not
  match, a certificate that has expired, and a chain this host does not trust.
- **Docker container sensors.** One `GET /containers/{name}/json` over the unix socket
  and nothing else — the probe never starts, stops or changes a container. It checks the
  running state, the `HEALTHCHECK` result where there is one, and the restart count.
- **SNMP sensors.** A single `GET` of a single OID over v1, v2c or v3, checked against a
  substring or a numeric range. Enough for a switch, a router or a NAS, and deliberately
  not a walk and not traps.
- **A guided tour** of the dashboard, driven by a data list of steps so a new feature
  adds a step rather than a new tour. It zooms into one example sensor and names its
  parts, says out loud that the data on screen is invented, explains the sample-data
  button, and offers to go deeper into sensors, incidents or alerts at the end.
- **Five views of one dashboard.** Cards and list as before, plus a foldable **tree**
  by site and group, a **wall** of tiles carrying the last forty checks as a
  heartbeat, and a **map** of your sites, drawn from coastlines that ship in the
  binary. They are one setting, not
  five pages, and the switcher in the top bar is one click wide.
- **Sites.** A named place — the cellar rack, the VPS at a hoster — with a kind and
  optional coordinates. Sensors point at one by name, which is what lets the
  configuration file describe a place with a single line. Optional throughout: a
  sensor without a site behaves exactly as it did before sites existed.
- **An account menu** in the top bar: who is signed in, their role, the theme,
  density and language switches, a way into Settings and **Sign out** — which used
  to be reachable only from the bottom of the Settings page.
- **One search box, and it searches everything.** The field in the middle of the top
  bar finds sensors, sites, channels, incidents, the individual probe messages of the
  retention window, the settings panels and — for administrators — the accounts, and
  takes you to whichever you picked. It matches literally, so a `%` is a percent sign,
  and it never looks at a credential. See [The search
  box](/configuration/dashboard.md#search).
- **A dashboard that moves when a probe lands.** A result redraws the one card it
  belongs to rather than the whole board, so an open tree branch stays open and the
  focus stays where you left it. A **Live** indicator in the top bar shows whether the
  event stream is connected, and turns it off (`ui.live`) if you would rather it did
  not. See [Live updates](/configuration/dashboard.md#live).
- **A top bar that holds one line at every width.** The words go first and the icons
  stay; when even those do not fit, the four working controls — layout switcher,
  Customise, New sensor, Live — fold into a `⋮` beside them and give their line to
  the search field. Below about 620 pixels the field leaves the bar rather than shrink
  to a stub, and a magnifier in the row lays it back over the bar at full width — the
  field does not go in behind the `⋮`, because a search box that has to be unfolded
  out of a menu is a search box nobody on a phone uses. One line from 320 pixels to
  2400, with less on it.
- **Settings in named tabs** with icons, one category on screen at a time instead of
  ten identical panels in a column. See
  [How the settings page is laid out](/configuration/dashboard.md#arrangement).
- **A header made of widgets.** The strip at the top of the dashboard — the status
  ring and the four figures — can be rearranged, added to and emptied: a clock, the
  recent incidents, the slowest sensors, a small map, shortcuts. Arranged by dragging
  the tiles or from Settings, stored per account. See
  [The header, as widgets](/configuration/dashboard.md#widgets).
- **A filter line on the incidents screen** — by state, by sensor, by period and by a
  word from the message, with a reset that puts the whole list back.
- **Backup and restore from the dashboard.** The configuration, or that plus the
  incidents and the rollups of the last 7, 30 or 90 days, written out as one JSON
  document and read back in after a format check and a byte-exact safety copy. The
  file carries secrets in clear text, which is stated rather than hidden — see
  [Backup and restore](/operations/backup.md).
- **A setup recipe in the channel editor.** Each channel type explains how to get its
  credentials — `@BotFather` for Telegram, the webhook path for Discord, the homeserver
  and access token for Matrix — under the fields, in the dialog where the question is
  actually asked. See [Getting the
  credentials](/concepts/alerts.md#getting-the-credentials).

- **A second interface language.** German joins English — since the 0.1.0 tag, so it
  ships with 0.2.0. The dictionary is a file
  beside the English one — same keys, same order, same placeholders, held there by a
  test — and one entry in the two lists that say what the interface offers, so the
  next language is no code at all. The switch is in Settings and in the account menu,
  and it covers dates and numbers as well as words. Three surfaces stay English on
  purpose: the [watchdog page](/operations/troubleshooting.md#the-dashboard-will-not-load),
  `doctor`, and the channel types and recipes the server sends as its own text.

- **Maintenance windows.** Silence a sensor or a group for a defined period —
  expected downtime should not open an incident and should not count against the
  uptime figure. The check keeps running and the result is recorded; what it is spared
  is the incident, the alert and the arithmetic. Recurring weekly or a single stretch
  of time, in the zone the person creating it is in.

- **Dependencies between sensors.** Mark the router as a parent of everything behind it,
  so one power cut produces one incident and one alert instead of thirty. A sensor
  behind a parent that is down is excused: no incident, no alert, and the checks it fails
  in the meantime do not count against its uptime — while the probe keeps running.
  Chains work; circles and unknown parents are refused. The same mechanism as a
  maintenance window, with a second reason.

- **Symbols on sensors, places and groups.** Twenty-six drawings ship in the binary
  and any image can be uploaded to the database instead — PNG, JPEG or GIF, never
  SVG, because a document that may carry script does not belong on the dashboard's own
  origin. A group's heading can wear one too, along with a colour from the same six the
  accent setting offers, which is the half of "per-group colours" that used to be a
  roadmap line of its own. Uploaded images are bytes in the one SQLite file rather than
  files beside it, so copying that file is still the whole backup, and an image
  something still points at cannot be deleted without saying so. See
  [Symbols](/configuration/icons.md).
- **Six more sensor types.** An SSH banner, SMTP and IMAP greetings, a UDP port, an
  ICMP TTL/hop probe and an HTTP redirect chain that reports where it ends. Each is
  the smallest exchange that answers its question; see
  [Sensors](/concepts/sensors.md).
- **A sensor editor that chooses.** The type is a grouped, searchable chooser;
  group, place, tag and dependency fields use the same picker; the per-type
  options are chips, with the default as a visible choice. Tags have settings of
  their own — a symbol, a colour and a place in the order under Settings →
  Monitoring → Tags — in the same shape groups have, while both remain words
  written on a sensor.
- **Drag-to-arrange groups.** The rows in Settings → Monitoring, or the group
  headings on the dashboard itself, are dragged into the order the dashboard
  should show them in; the whole order is written at once, and the position number
  in the editor remains as the keyboard path. (The
  comparison view this item once promised is the **tree**, the **wall** and the
  **map**, and pinning a sensor to the top is the
  [header you build out of widgets](/configuration/dashboard.md#widgets).)

- **Escalation.** A second list of channels and a delay on the sensor: an incident
  that is still open and unacknowledged after that long is told to the second list
  once, and an acknowledgement stops it. The incident records that the message went
  out, so a restart cannot send it twice.
- **Export for the configuration file.** The dashboard writes the sites, channels
  and sensors it holds as a `probeglass.yaml` — the file the daemon already reads —
  so a setup made in the browser can become the versioned one. Accounts, incidents
  and history stay out; that is what the JSON backup is for. Example data is left
  out unless it is asked for.

## Done — 0.3.0

- **A `/metrics` endpoint.** A homelab that already runs a monitoring stack scrapes
  ProbeGlass instead of duplicating its checks. Sensor status, the three uptime
  windows, the last latency and the open incidents are exposed in the Prometheus
  text format, behind a read-only token of their own: a scraper is a second program
  on the network and has no business holding an administrator's API key. Turning
  the token off answers `404`, so an installation that does not use Prometheus does
  not advertise the endpoint. See [Metrics](/operations/metrics.md).
- **SNMP v3 and device templates.** The sensor speaks v1 and v2c already; v3 adds a
  user, authentication and, with `authPriv`, encryption, and its passphrases are
  masked like a community string. The type field becomes a searchable catalogue of
  every sensor, and beside the individual ones are QNAP, Synology, UniFi, APC UPS and
  generic HOST-RESOURCES templates. A template creates its ticked checks as ordinary
  sensors in one group, in one transaction; they remain editable because vendor OIDs
  move between firmware versions. See [Sensors](/concepts/sensors.md#device-templates).
- **Application templates and deeper MOS discovery.** A template check can carry
  HTTP/TCP/ping target patterns and an API token, and HTTP checks can read a JSON
  value with an optional list match. The MOS NAS OS template uses that to read CPU
  load, temperature and memory, and its Check device asks MOS for the disks,
  pools, Docker/LXC containers, VMs and hardware sensors it actually has, offering
  each as a tickable sensor.
- **Network scan.** A private IPv4 range of at most 256 addresses, the fixed port
  list the templates already use, optional SNMP identification, and ping, HTTP, TLS
  and SNMP checks offered for what answered. See
  [Scanning a network](/operations/network-scan.md).
- **Certificate inventory.** Every certificate an HTTPS, TLS-enabled TCP or TLS
  sensor has seen, on one page and sorted by expiry, with the sensor and service it
  belongs to. One row per sensor, replaced on renewal. See
  [The certificate inventory](/operations/certificates.md).
- **Public status page.** A read-only, server-rendered page at `/status/<token>`
  for the people a homelab serves: the published sensors with their 24-hour,
  7-day and 30-day uptime and the incidents of the last thirty days. The link is
  revocable and separate from the selection; no target or probe detail is drawn.
  See [The public status page](/operations/status-page.md).

## Done — 0.4.0, the redesign

- [x] **A new look for everything.** Glass panels over a soft aura, a display
  typeface for headings, and a new mark. The dashboard opens with one sentence
  that says what is wrong, every sensor is a lamp in a rack, and the same look
  carries through the sign-in, the dialogs, the editor and the status page.
- [x] **Settings you can find your way through.** An overview of tiles to start
  from, a sidebar of categories with jump links, visual pickers instead of
  dropdowns, and the help text folded into small "?" buttons.
- [x] **Eight themes.** Light, Mist, Midnight, Black, Graphite, Forest and Plum,
  or Auto to follow the system, each with its own accent, density and typeface
  choices.

## Done — 0.5.0, the homelab comes in

- [x] **Read-only API keys.** Several named, revocable keys that can read but
  never change anything, for a wall dashboard, a script or a smart home.
- [x] **Home Assistant.** A custom integration, installable through HACS, that
  shows every sensor as an entity, built on a read-only key; and Home Assistant
  as an alert channel, through any of its notify services.
- [x] **A syslog receiver.** Devices send their logs to ProbeGlass; a syslog
  sensor goes down on a matching message, or when a device goes quiet.
- [x] **Scheduled backups with a history.** A nightly backup into a folder you
  choose, the last few kept, each listed in Settings with a restore button.
- [x] **Invitations and last activity.** An invitation link instead of a
  password passed on by hand, and when each account was last active.
- [x] **Duplicati, UPS and container updates as sensors.** Every Duplicati job
  with its runs, a UPS over NUT with its full readings and charts, and which
  running containers have a newer image.
- [x] **E-mail alerts and a weekly report.** SMTP as a channel, and a weekly
  summary of uptime, outages and backups to the channels you pick.

## Done — 0.6.0, sensors that say what they measured

- [x] **Metrics for more sensors.** SNMP and JSON values with their units, on the
  card and as curves with their alarm limits; toner levels as a percentage.
- [x] **APC UPS like NUT.** One check reads the PowerNet MIB and fills the UPS
  window.
- [x] **Which containers have an update**, with versions, in the sensor's window.
- [x] **Messages that read**: versions and health texts from the applications,
  no repeated latency.
- [x] **A smarter network scan**: names, HTTPS detection, the applications' own
  checks.

## Done — 0.7.0, knows your network, guards itself

- [x] **A network scan that says what each device is**, sorts out what is worth
  watching and names the application behind every port.
- [x] **Encrypted backups**, an **audit log** and a **security check** under
  Settings → Security.
- [x] **A hardened container**: root dropped after the start, capabilities
  masked, pinned supply chain, more scanners and fuzzing in CI.

## Done — 0.8.0, mail worth reading, disks and bandwidth watched

- [x] **A MOS sensor.** Disks, pools, temperatures and SMART from the MOS API,
  with charts like the UPS.
- [x] **A speed test sensor.** Download, upload and ping over time.
- [x] **E-mails in the ProbeGlass look**, with a visual editor and templates, and
  alerts and the weekly report in English or German.
- [x] **A container log that can be read**, with advice under each warning and a
  link to the documentation.
- [x] **Long-term uptime that counts every probe**, and backups that keep the
  maintenance windows, the excused probes and the status page's sensors.

## Done — 0.9.0, alerts in your words, a map that shows what is wrong

- [x] **An editor for the messages of every channel**, which writes right in the
  example message.
- [x] **Telegram without looking for a chat ID.** Paste the token, tap Start, confirm.
- [x] **A map that says what is wrong and where**, and sites placed on it by searching
  or with a click.
- [x] **Docker sensors that need only the socket**, without setting `PGID`.
- [x] **A public status page in the look of the dashboard.**

## Done — 1.0.0, stable

- [x] **A written promise** about
  [what stays the same within 1.x](/operations/upgrading.md#what-stays-the-same).
- [x] **A review of the security**, with its fixes in 0.9.0.
- [x] **Five ready-made texts in every message editor.**
- [x] **The image tag `1`**, which follows every 1.x release.

## Next

What comes after 1.0 is decided with the votes on the
[live roadmap](https://probeglass.dev/roadmap.html#vote).

## Later

- [ ] **SLA reports.** Monthly uptime per sensor and per group as a printable
  summary, built from the daily rollups that are already kept forever.
- [ ] **Remote probes.** A second instance reporting into the first, for
  watching the homelab from outside.
- [ ] **OIDC login** for homelabs that already run an identity provider.
- [ ] **Optional Postgres backend** for instances that outgrow one SQLite file.

## Out of scope

- **Agents and infrastructure discovery.** ProbeGlass watches what you tell it
  to watch; it is not a service-discovery or inventory tool.
- **Windows and macOS at all.** The container is the only thing that ships;
  there is no archive to unpack on a desktop.
- **A full SNMP poller.** ProbeGlass reads single OIDs over v1, v2c or v3, because
  that is what a switch, a router or a NAS is asked for. What stays out is the rest
  of it: a MIB walk, trap receivers, and the table-and-rate model that a serious
  poller is built around. A homelab that needs those wants a different program, and
  the generic webhook is the bridge.
- **Multi-tenancy.** One instance, one homelab. Several people can have accounts
  on it with different roles, but they all see the same sensors, the same history
  and the same incidents — ProbeGlass assumes one group of people who trust each
  other with the dashboard. Isolating two organisations from each other is a
  different product, and running two containers is the answer to wanting two.
- **Plugins loaded at runtime.** The sensor and channel interfaces are the
  extension point, and they live in the binary where they can be tested.

## Guiding constraints

Every item above is judged against the same four rules, which are why the project
exists:

1. **One container, no sidecars.** If a feature needs a second process to run, it is
   not this feature. A small pure-Go library is a different thing: it ships inside the
   one binary and costs nothing at run time. The bar is that the protocol would otherwise
   have to be written by hand and got wrong — DNS, TLS, SQLite and SNMP cleared it; a
   library that wanted to bring a daemon did not.
2. **One SQLite file.** The whole state is that file, and copying it is still a
   complete backup. The JSON export above does not replace it and is not a second
   store: it is a document written out of this one database and read back into it,
   which is what lets it say "without the history" when a file copy cannot.
3. **No frontend build step.** A change to a `.js` file is a reload.
4. **The numbers must be right.** Uptime percentages, gaps, and incident durations are
   the product. Anything that risks double-counting a probe or hiding a gap loses to
   anything that does not.

## Next steps

- [Architecture](/development/architecture.md)
- [Contributing](/development/contributing.md)
