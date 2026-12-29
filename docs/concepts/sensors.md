---
title: Sensors
sidebar_label: Sensors
description: Every sensor type, every option each one accepts, and how validation works.
---

# Sensors

A sensor is a name, a type, a target, an interval, and a handful of options that
depend on the type. Everything is editable in the web UI, and the same objects
can be declared in [YAML](/configuration/file.md).

| Type | Target | What it does |
|---|---|---|
| `http` | a URL | An HTTP request, optionally asserting on the status, headers, and body |
| `redirect` | a URL | The redirect chain and the address a URL ends on |
| `tcp` | `host:port` | A connection, optionally a TLS handshake and a send/expect exchange |
| `ssh` | a host or `host:port` | The SSH identification line, so sshd is told apart from any listener |
| `smtp` | a host or `host:port` | The `220` greeting an SMTP server sends on connect |
| `imap` | a host or `host:port` | The `* OK` or `* PREAUTH` greeting an IMAP server sends |
| `udp` | `host:port` | One datagram, optionally waiting for a reply that contains a string |
| `hop` | a host or IP | One ICMP echo with a chosen TTL, naming the router or destination that answers |
| `tls` | a host or `host:port` | A TLS handshake, reporting how long the certificate is good for |
| `ping` | a host or IP | ICMP echo requests, falling back to an unprivileged UDP ping |
| `dns` | a hostname | A DNS lookup against a resolver you choose, asserting on the records |
| `docker` | a container name | The state, health and restart count of a container on this host |
| `snmp` | a host or `host:port` | One OID from a switch, router or NAS, checked against a value you set |
| `docker_updates` | `*` or container names | Which running containers have a newer image under the same tag |
| `syslog` | a sender's IP or host name | The syslog messages a device sent: errors, a pattern, or silence |
| `duplicati` | a Duplicati address | Every backup job on a Duplicati server: overdue, failed or never run |
| `nut` | `ups@host` or a host | A UPS through Network UPS Tools: mains or battery, charge, runtime, load |
| `mos` | a NAS's address | The storage of a NAS running MOS: disks, SMART, pools, temperatures and power |
| `speedtest` | `cloudflare` or a LibreSpeed address | Download, upload and ping of a connection, with a limit for each |

In the dashboard the types are grouped as **Web**, **Network**, **Services** and
**Infrastructure**, in a chooser with a search field rather than a long
dropdown. The options each type adds are chips, so the choice that is switched
off — "leave it at the default" — is visible beside the ones that are not. The
group, place and **Depends on** fields use the same kind of picker: the group
search names a new group when the word is not there yet, sites are grouped by
kind, and the other sensors are listed with the status each one has right now.

## Common settings {#common-settings}

These apply to every type.

| Setting | Default | Bounds | Meaning |
|---|---|---|---|
| `interval` | 60 | ≥ 5 | Seconds between probes |
| `timeout` | 10 | 1–600 | Seconds before a probe is abandoned and counted as failed |
| `retries` | 1 | ≥ 1 | Consecutive failures before an incident opens and alerts fire |
| `group` | — | | Free-text label; sensors in a group are drawn together |
| `tags` | — | | Labels for filtering and search; their symbol, colour and order are set under Settings → Monitoring → Tags |
| `reminder_every` | 0 | ≥ 0 | Seconds between repeat alerts while a sensor stays down; 0 disables them |
| `enabled` | true | | A disabled sensor is not probed and shows as Paused |
| `channels` | — | | Which [alert channels](/concepts/alerts.md) this sensor notifies |

Values outside those bounds are clamped on save rather than rejected, so a
generated configuration file with `interval: 1` produces a sensor that runs every
five seconds instead of a pile of overlapping probes.

### About retries {#about-retries}

`retries` is a debounce, not a retry. ProbeGlass does not re-run a failed probe
immediately — it counts *consecutive scheduled failures* and opens an incident
when the count reaches the threshold. With `interval: 60` and `retries: 3`, a
service that goes down at 12:00:20 is reported at 12:02:20, and a single dropped
packet at 03:00 never wakes you up.

While a sensor is in the failure streak but below the threshold, its status is
**Flaky** — a yellow pill, not a green one and not a red one. That is deliberate:
the honest answer to "is it up?" at that moment is "the last probe failed and it
has not failed often enough to say it is down", and showing green would be a lie.
Flaky opens no incident and sends no alert: the incident log is for outages, and a
message per dropped packet is noise. It is still on the dashboard, so a sensor that
flaps without ever reaching its threshold is visible rather than silent.

**Pending** is the fourth thing the pill can say and means something narrower: the
sensor has never been probed, so there is nothing to report yet. That is what a
freshly created sensor reads for the seconds before its first probe.

## `http` {#http}

Target: a full URL, including the scheme.

| Option | Type | Default | Meaning |
|---|---|---|---|
| `method` | string | `GET` | Request method |
| `expected_status` | string | `200-399` | Accepted status. `200`, `200-299`, `2xx`, or a comma-separated list |
| `headers` | object | | Extra request headers |
| `user_agent` | string | — | Overrides the User-Agent header |
| `basic_auth_user`, `basic_auth_pass` | string | — | HTTP basic authentication |
| `bearer_token` | string | — | `Authorization: Bearer …` |
| `body` | string | — | Request body, for POST/PUT/PATCH |
| `body_contains` | string | — | Fail unless the response body contains this substring |
| `body_not_contains` | string | — | Fail if the response body contains this substring |
| `body_regex` | string | — | Fail unless the response body matches this regular expression |
| `expected_headers` | object | — | Response headers that must each contain a given substring |
| `max_body_bytes` | int | `262144` | How much of the body to read |
| `follow_redirects` | bool | `true` | Set false to treat a redirect as the answer |
| `insecure_skip_verify` | bool | `false` | Accept self-signed certificates. **Per sensor, never global** |
| `cert_warn_days` | int | — | Fail when the certificate expires within this many days |
| `json_path` | string | — | A field of a JSON answer to judge with `json_expect`, `json_present`, `json_min` or `json_max` |
| `unit` | string | — | With `json_path`: the value's unit (`%`, `°C`). The value is then stored per probe, shown on the card and drawn as a chart |
| `show` | string | — | A JSON field to put into the message, such as `version` |
| `show_label` | string | — | The word before it: `Nextcloud` makes "HTTP 200 OK · Nextcloud 32.0.2" |
| `show_text` | bool | `false` | Put the first line of a text answer into the message ("Healthy") |

`body_contains` and `expected_status` together are what turn a liveness sensor
into one that means something. A reverse proxy whose backend is dead usually
returns `200 OK` with an error page; only the body assertion catches that.

`show`, `show_label` and `show_text` change nothing about up or down: they make
the message say what the application says about itself, which is the line worth
reading on a card. The application templates use them for versions and health
texts.

`insecure_skip_verify` exists because self-signed certificates are normal in a
homelab. It is never enabled globally and never inferred — if you want it, you
ask for it on that sensor, and the setting is visible in the sensor's own
configuration, not hidden in a global switch.

```yaml
- name: Home Assistant
  type: http
  target: https://ha.lan:8123/manifest.json
  interval: 60s
  options:
    insecure_skip_verify: true
    body_contains: '"name":"Home Assistant"'
```

## ↪️ `redirect` {#redirect}

Target: a full URL, including the scheme.

Walks the redirects itself rather than following them silently, and reports the
codes and the address it ends on: `301 → 302 → 200 · final https://example.org/`.
The ordinary `http` sensor either follows the chain or treats the first redirect
as the answer; this one exists for the question where an address actually ends up,
which is what notices a domain move or a captive portal in front of a page.

| Option | Type | Default | Meaning |
|---|---|---|---|
| `max_hops` | int | `10` | Redirects to follow, 1–30; a longer chain fails |
| `expected_final` | string | — | Fail unless the final URL contains this substring |
| `expected_status` | string | `200-299` | Accepted status of the final response |
| `insecure_skip_verify` | bool | `false` | Accept self-signed certificates |

```yaml
- name: Website redirect
  type: redirect
  target: https://example.org
  interval: 15m
  options:
    expected_final: https://example.org/
```

## `tcp` {#tcp}

Target: `host:port`.

| Option | Type | Meaning |
|---|---|---|
| `tls` | bool | Perform a TLS handshake after connecting |
| `server_name` | string | SNI and verification name, when it differs from the target host |
| `insecure_skip_verify` | bool | Accept self-signed certificates when `tls` is on |
| `send` | string | Text to write after connecting. `\r` and `\n` are expanded |
| `expect` | string | Fail unless the response contains this substring |

`send`/`expect` covers the protocol-aware sensors that a bare port sensor cannot:
SMTP, IMAP, MQTT, PostgreSQL, and anything else that greets you with a banner.
The response is read until `expect` is found or the timeout expires.

```yaml
- name: SMTP greeting
  type: tcp
  target: mail.lan:25
  interval: 5m
  options:
    expect: "220 "
```

## `ssh` {#ssh}

Target: a hostname, or `host:port`. A bare hostname means port 22.

Connects and reads the identification line an SSH server sends before any
handshake, for example `SSH-2.0-OpenSSH_9.6p1`. That line is enough to tell "sshd
is answering" from "something is listening on port 22". Lines some appliances send
before the identification line are skipped, as RFC 4253 allows.

| Option | Type | Meaning |
|---|---|---|
| `expect` | string | Fail unless the banner contains this substring, for pinning a version |

```yaml
- name: NAS SSH
  type: ssh
  target: nas.lan
  interval: 5m
  options:
    expect: OpenSSH
```

## `smtp` {#smtp}

Target: a hostname, or `host:port`. A bare hostname means port 25.

Reads the greeting an SMTP server sends on connect; RFC 5321 says it begins with
`220`. `tls` opens the connection over implicit TLS, as port 465 does — it does
not perform STARTTLS.

| Option | Type | Default | Meaning |
|---|---|---|---|
| `tls` | bool | `false` | Connect over implicit TLS |
| `server_name` | string | the target's host | SNI and verification name |
| `insecure_skip_verify` | bool | `false` | Accept self-signed certificates when `tls` is on |
| `expect` | string | — | Fail unless the greeting contains this substring |

## `imap` {#imap}

Target: a hostname, or `host:port`. A bare hostname means port 143; use `tls`
for port 993.

Reads the untagged greeting an IMAP server sends on connect. RFC 3501 allows
`* OK` and `* PREAUTH`; `* BYE` is a failure.

| Option | Type | Default | Meaning |
|---|---|---|---|
| `tls` | bool | `false` | Connect over implicit TLS |
| `server_name` | string | the target's host | SNI and verification name |
| `insecure_skip_verify` | bool | `false` | Accept self-signed certificates when `tls` is on |
| `expect` | string | — | Fail unless the greeting contains this substring |

## `udp` {#udp}

Target: `host:port`.

Sends one datagram and, when `expect` is set, waits for a reply containing it. UDP
has no handshake, so without `expect` the probe can only report that the packet
left — not that anything is listening. With it, the check is real: DNS over UDP, a
status reply from a game server, a collector that answers.

| Option | Type | Meaning |
|---|---|---|
| `payload` | string | Bytes to send. `\r` and `\n` are expanded; empty sends an empty datagram |
| `expect` | string | Fail unless a reply contains this substring; empty does not wait for one |

The socket is connected, so an ICMP port-unreachable is reported as a probe
failure when a reply is awaited.

```yaml
- name: UDP echo service
  type: udp
  target: 192.168.1.5:9999
  interval: 60s
  options:
    payload: PING
    expect: PONG
```

## `tls` {#tls}

Target: a hostname, or `host:port`. A bare hostname means port 443.

| Option | Type | Default | Meaning |
|---|---|---|---|
| `server_name` | string | the target's host | The name to send as SNI and to verify the certificate against |
| `cert_warn_days` | int | `14` | Fail when fewer days are left; `0` switches the check off |
| `insecure_skip_verify` | bool | `false` | Accept any certificate; the message then says the check was skipped |

HTTP and TCP sensors read a certificate as well, so this type adds no capability —
it is the place to say that the certificate *is* the subject. The probe connects,
completes a handshake, and reads the leaf certificate; the message carries the
remaining days, and a certificate that has already run out fails whatever
`cert_warn_days` says.

The three ways a certificate can be wrong are reported separately, because they
are fixed in three different ways: a name that does not match the one you asked
for, a certificate that has expired or is not valid yet, and an issuer this host
does not trust — the last being the usual self-signed homelab appliance, which is
what `insecure_skip_verify` is for.

```yaml
- name: Home Assistant certificate
  type: tls
  target: ha.lan:8123
  interval: 6h
  options:
    cert_warn_days: 21
```

## `docker` {#docker}

Target: a container name or id on the host whose Docker socket is mounted into
the ProbeGlass container.

| Option | Type | Default | Meaning |
|---|---|---|---|
| `socket` | string | `/var/run/docker.sock` | Path to the Docker socket |
| `expect_running` | bool | `true` | Set false to watch a container that is supposed to be stopped |
| `expect_health` | string | `healthy` | `healthy`, `starting`, or `unhealthy`; empty switches the check off |
| `max_restarts` | int | `0` | Fail above this many restarts; `0` switches the check off |

The probe asks the Docker Engine API for one container's inspect output and reads
four things from it: whether it is running, what state it reports, what its health
check last said, and how often it has restarted. The restart count is in the
message on every probe, whether or not you set a limit — seeing the number is what
tells you the limit is worth setting.

`expect_health` is on by default, and it needs a container with a `HEALTHCHECK`.
Most containers have none, and such a container can never report `healthy`, so it
is reported down with the reason spelled out — together with the name of the
option that switches the check off.

A socket that is missing or unreadable fails the probe with a message that says
which it is, rather than failing to save the sensor: the socket belongs to the
host, and it may well not be there while you are writing the sensor.

Mounting the socket is all it takes:

```yaml
    volumes:
      - /var/run/docker.sock:/var/run/docker.sock:ro
```

The socket belongs to root and to a group whose number differs from host to host.
ProbeGlass looks that group up at the start and keeps it, so `PGID` stays as it is.
There are two exceptions:

- **The container was started with `--user` or `user:`.** Then ProbeGlass is not root
  at the start and cannot take a group. Pass it yourself with `--group-add` or
  `group_add:`; `stat -c '%g' /var/run/docker.sock` on the host prints the number.
- **The socket is mounted at another path.** Set `PGID` to that number.

:::warning
Mounting the Docker socket gives the container root on the host. Read
[The Docker socket is root on the host](/concepts/security.md#docker-socket) before
you do, and check that it is what you want.
:::

```yaml
- name: Home Assistant container
  type: docker
  target: homeassistant
  interval: 60s
  options:
    max_restarts: 3
```

`expect_health` is absent above for that reason: the example watches whether the
container is up and how often it has restarted, and asks nothing of a health check
that may not exist. In the dashboard the same choice is the empty entry in the
health chips, the first one labelled "only check that it runs".

## 🆕 `docker_updates` {#docker-updates}

Target: `*` for every running container, or a comma-separated list of container
names.

| Option | Type | Default | Meaning |
|---|---|---|---|
| `socket` | string | `/var/run/docker.sock` | Path to the Docker socket |
| `ignore` | string | — | Comma-separated container names to leave out |
| `alert` | bool | `false` | An available update is a problem, not only a line in the message |

The probe reads the image each container runs from the Docker socket, asks the
image's registry which manifest the tag points at now, and reports the container
when none of the image's digests is that one: the container runs
`nextcloud:latest`, and `latest` has moved on. It asks with a `HEAD` request, which
Docker Hub does not count against its pull limit, and it never pulls, restarts or
changes anything.

Public images on Docker Hub, GHCR, lscr.io, Quay and other registries that hand
out anonymous tokens work without a login. An image it cannot check — one built
locally, one from a private registry, one pinned by digest — is named in the
message with the reason, and does not make the sensor fail. The sensor fails only
when nothing at all could be checked, or, with `alert`, when an update is there.

The card says **2 updates** or **Up to date** rather than "Up", and the sensor's
window lists every container: the ones with an update first, with the running
version and the one available when the image carries an
`org.opencontainers.image.version` (or linuxserver `build_version`) label, then
the ones that could not be checked and why, then the rest. Where an image has no
version label the short digests are shown instead.

The interval is at least 15 minutes and defaults to six hours in the dashboard:
images do not change by the minute, and registries are entitled to notice a
program that asks as if they did.

```yaml
- name: Container updates
  type: docker_updates
  target: "*"
  interval: 6h
  options:
    ignore: probeglass, watchtower
```

## `snmp` {#snmp}

Target: a hostname or IP, optionally with a port — a bare host means port 161.

| Option | Type | Default | Meaning |
|---|---|---|---|
| `oid` | string | — | The object to ask for, dotted. **Required** |
| `community` | string | `public` | v1/v2c community string. A shared secret, masked in the API |
| `version` | string | `2c` | `2c`, `1` or `3` |
| `username` | string | — | v3 user name, required for version 3 |
| `security_level` | string | `authPriv` | v3: `noAuthNoPriv`, `authNoPriv` or `authPriv` |
| `auth_protocol` | string | `SHA` | v3: `MD5`, `SHA`, `SHA-224`, `SHA-256`, `SHA-384`, `SHA-512` |
| `auth_pass` | string | — | v3 authentication passphrase, masked in the API |
| `priv_protocol` | string | `AES` | v3: `DES`, `AES`, `AES-192`, `AES-256` |
| `priv_pass` | string | — | v3 privacy passphrase, masked in the API |
| `context_name` | string | — | v3 context, usually empty |
| `expect` | string | — | Fail unless the value contains this substring |
| `min`, `max` | number | — | Bounds a numeric value must lie within |
| `unit` | string | — | The value's unit, such as `°C` or `%`. Known objects (temperatures, loads, levels) get theirs without it |
| `percent_of` | string | — | A second OID holding the maximum: the value is shown and judged as its share, in percent. For toner and ink levels |
| `profile` | string | — | `apc-ups` reads an APC UPS as a whole instead of one OID; see below |

This is one `GET` of **one OID**. No walk and no traps — a switch, a router or a
NAS answers "how warm is the CPU", "how long has it been up" and "how much ink is
left" with a single request each, and that is the whole job. A walk enumerates a
device's entire MIB, which is a different tool with a different cost, and it is not
this one.

Version 3 adds a user, authentication and, with `authPriv`, encryption. The form
shows only the fields the chosen version and security level use; an empty version
means 2c and an empty security level means `authPriv`, the same defaults the prober
uses. v1 is there for equipment old enough to refuse 2c, and nothing else.

The community and both v3 passphrases have a **Generate** button: it makes 128
random bits as hex, shows the value and copies it, so it can be entered on the
device and in the sensor in the same step. The same button appears on an HTTP
basic-auth password and on a generic webhook's HMAC secret.

A numeric value is stored with every probe, so the card shows it — `43 °C`,
`87%` — and the sensor's window draws it over time with the `min`/`max` limits,
instead of a response time that says nothing about a temperature.

With `profile: apc-ups` the sensor reads the APC PowerNet MIB in one request:
status, charge, runtime, load, voltages, temperature, the last self-test and the
reason for the last switch to battery. It is judged and shown exactly like a
[`nut`](#nut) UPS, with the same options (`min_charge`, `min_runtime`,
`ignore_on_battery`) and the same window; the APC template uses it.

You must give at least one of `expect`, `min` or `max` (not with a profile). That the agent answered at
all is what a `ping` already tells you, so the value has to be judged against
something you wrote down, or the sensor is a liveness check wearing a number.

OIDs are written as dotted numbers — `1.3.6.1.2.1.1.3.0` is uptime. Names such as
`sysUpTime.0` are refused: resolving a name needs a MIB file, and a tool that
quietly guesses at one quietly watches the wrong thing. Values are shown as they
arrive; non-printable ones (a MAC address is six raw bytes) are shown as hex rather
than as punctuation soup, and uptime is shown as `1h 11m` as well as raw.

:::warning
SNMP v2c is unauthenticated and the community string travels in clear text. Use it
on a trusted network only, and prefer v3 with `authPriv` where the device supports
it — see [SNMP v2c sends the community in clear
text](/concepts/security.md#snmp-v2c).
:::

### Device templates

**New sensor** first asks what to add: a template, a single sensor or a network
scan. Once one is chosen the three become tabs, so the others stay one click
away. The address, name, group and credentials
entered for one template are kept for the next template in the same dialog, so a
device can receive several sets of sensors without being typed in again.

The cards sort alphabetically by default. Drag one onto another to arrange your
own order; it is remembered on your account, and the **A–Z** button next to the
filters clears it. The filter button opens the vendor, system and "watches" chips
only when they are wanted; what is chosen appears as removable chips under the
search box.

The sensor catalogue carries a template library: **QNAP**, **Synology**, **UniFi**,
**APC UPS**, **MikroTik**, **pfSense/OPNsense**, **Proxmox**, **TrueNAS**, printers
and a generic **HOST-RESOURCES** set for almost anything else. The templates are
filtered by vendor, system and what they watch (availability, CPU, temperature,
storage, power), and the detail view names the MIB or community template the OIDs
were checked against.

Choosing one asks for the device's address and SNMP credentials. **Check device**
makes one real SNMP request before anything is created: the box answers with its
own `sysDescr`, so a wrong address, a wrong community or the wrong vendor's
template is visible before a dozen sensors exist. The checks are then ticked (all
of them by default) and created as ordinary sensors in one group, in one
transaction. Nothing is hidden afterwards: every sensor has the same options as one
made by hand, and a vendor OID that differs on your firmware is edited, not worked
around.

The QNAP and Synology templates carry disk 1–4 temperatures as separate checks. A
NAS with more or fewer bays is a matter of unticking and adding one by hand; the
template does not guess at a table it has not walked.

Some vendor OIDs were cross-checked against the community [PRTG Device
Templates](https://gitlab.com/PRTG/Device-Templates) (BSD-3-Clause); the
**Source** line in a template's detail view names the MIB or template its numbers
came from.

The template cards carry the vendor or application mark — QNAP, Synology, UniFi,
MOS, Home Assistant and the rest — from [Dashboard
Icons](https://github.com/homarr-labs/dashboard-icons) (Apache-2.0). The icon is
kept on the sensors a template creates unless the individual check brings its own
(disks, CPU, temperature, containers).

### Application templates and MOS

A template does not have to be SNMP. Its checks may be HTTP, TCP or ping, each
with a target pattern: `{address}` is what you typed and `{host}` is its host
without a scheme or port, so one template can request
`http://{address}:8123/` or `{host}:1883`. A template may also ask for a
credential such as an API token; it is stored with the created sensors and masked
in the API like every other secret.

**MOS NAS OS** goes further than a fixed list. It uses the MOS API under
`/api/v1`, authenticated with a Bearer token:

1. Create an admin token in MOS — **Settings → Token → MOS Admin API Token**, or
   `POST /api/v1/auth/admin-tokens` — and copy it.
2. Apply the **MOS NAS OS** template, enter the NAS address (with `:998` if the API
   is on its own port) and paste the token.
3. **Check device** reads CPU load, CPU temperature and memory, then asks MOS what
   the box actually has: its **disks** (temperature where the disk reports one,
   and SMART status), **pools** (mounted), **Docker and LXC containers** (running;
   Docker is a status check, not a CPU one), **VMs** (running) and its **hardware
   sensors** (temperature, fans, voltage, power). Removable and USB disks — a boot
   stick, for example — are left out, because they answer neither a temperature nor
   SMART. Each found part becomes a ticked suggestion in the same dialog; untick
   what you do not want and apply the rest. The sensors are created with the icon
   of the check that made them.

The MOS checks are ordinary HTTP sensors with a JSON value: `json_path` names the
field (`cpu.load`, `temperature.0.value`), `json_match_key`/`json_match_value`
select one item from a list (`name` = `sda`), and `json_expect`, `json_min` or
`json_max` judge the result. The same options work on any JSON API, not only MOS.

To watch the storage as a whole with one sensor, rather than one per disk and
pool, use the [`mos`](#mos) type instead.

The homelab applications in the catalogue use the same template shape: Home
Assistant, Pi-hole, AdGuard Home, Grafana, Portainer, Jellyfin, Uptime Kuma,
Node-RED, Mosquitto and Shelly. A template's first check is what **Check device**
runs, so a wrong port or token is visible before the sensors are created.

Applications with an API key have a template of their own: **Sonarr**, **Radarr**,
**Lidarr**, **Prowlarr**, **Bazarr**, **Seerr** (formerly Overseerr and
Jellyseerr), the **Portainer API** and **Paperless-ngx**. Each asks for the key once and checks the
application's own status endpoint. The key travels in the header the application
expects — `X-Api-Key` for the *Arr apps, `X-API-Key` for Bazarr and Portainer,
`Authorization: Token …` for Paperless — and is masked in the API like every other
credential. The *Arr templates also check the `appName` in the reply, so a key
pasted into the wrong application is caught.

The **Ubiquiti** templates cover the product line, not only access points:
**UniFi Switch**, **UniFi Gateway / Dream Machine**, **UniFi Protect**, **UniFi
Access**, **UniFi Talk**, **airMAX / airFiber** and **EdgeMAX**. Each watches
standard-MIB uptime and reachability; airMAX adds board temperature. SNMP has to
be enabled for the device in the UniFi or UISP controller first.

Vendor OIDs are a starting point, not a promise. UniFi's MIB, for example, has no
CPU, memory or temperature objects, and not every firmware answers its private
uptime object — so that template asks the standard uptime OID and adds an ICMP
check, leaving the rest to the controller.

```yaml
- name: Switch is the model I think it is
  type: snmp
  target: 192.168.1.2
  interval: 5m
  options:
    oid: 1.3.6.1.2.1.1.1.0
    community: homelab-ro
    expect: RB5009
```

## `ping` {#ping}

Target: a hostname or IP address.

| Option | Type | Default | Meaning |
|---|---|---|---|
| `count` | int | `3` | Echo requests per probe, up to 20 |

The sensor tries an unprivileged datagram ICMP socket first and falls back to a
raw socket. In a container this is where things go wrong most often: without
`NET_RAW`, and with `net.ipv4.ping_group_range` not covering the container's uid,
neither socket can be opened. When that happens the sensor fails with a message
saying precisely which socket it tried and what the kernel said, rather than a
bare timeout that sends you looking at the network.

Two failures that used to read the same are told apart, because they send you to
different places: a probe that **left this host** and got nothing back says
`no ICMP reply from … (3/3 lost)` and the network is the suspect, while a probe whose
socket **refused to send at all** says `could not send ICMP to …` and names the
kernel's reason — with the `NET_RAW` hint appended when that is what it was.

## `hop` {#hop}

Target: a hostname or IP address.

Sends one echo request with a chosen time-to-live and reports what answered. A TTL
of 1 asks the first router; a larger one asks the router that many hops away, and a
packet that reaches the destination answers as itself.

| Option | Type | Default | Meaning |
|---|---|---|---|
| `ttl` | int | `1` | Time-to-live to send with, 1–255 |

A router whose TTL ran out answers with ICMP Time Exceeded, and that answer is the
success of the probe: the hop exists and named itself. The message says either
`hop 3 · 192.168.1.1 · time exceeded` or `hop 3 · reached 1.1.1.1`.

This sensor needs a raw ICMP socket, which means `CAP_NET_RAW` in the container —
the same capability ping sensors use. Unlike ping, it cannot fall back to an
unprivileged datagram socket: the router's address is in the Time Exceeded message,
and a ping socket does not hand that message over. Without the capability the probe
says so and names it.

```yaml
- name: First hop
  type: hop
  target: 1.1.1.1
  interval: 60s
  options:
    ttl: 1
```

## `dns` {#dns}

Target: a hostname to look up.

| Option | Type | Default | Meaning |
|---|---|---|---|
| `record_type` | string | `A` | `A`, `AAAA`, `CNAME`, `MX`, `TXT`, `NS`, `SRV`, or `PTR` |
| `resolver` | string | system | `1.1.1.1` or `192.168.1.1:53` — the server to ask |
| `expected` | string | — | Comma-separated substrings the answers must contain |
| `expect_all` | bool | `false` | Require every item in `expected`, not just one |

Queries are built with `golang.org/x/net/dns/dnsmessage` rather than the system
resolver, so the sensor asks a server you name and inspects the records that
actually came back. That is the difference between "DNS works" and "this
internal name resolves to the address I expect from the resolver my clients
use":

```yaml
- name: Nextcloud resolves internally
  type: dns
  target: cloud.lan
  interval: 5m
  options:
    resolver: 192.168.1.1:53
    record_type: A
    expected: 192.168.1.42
```

## `syslog` {#syslog}

Target: the sender — its IP address, or the host name its messages carry.

A syslog sensor does not send anything. ProbeGlass listens for syslog when
[`PROBEGLASS_SYSLOG_LISTEN`](/configuration/environment.md) is set, for example to
`:5514`, over UDP and TCP, in both common formats (RFC 3164 and RFC 5424), and keeps
the last 200 messages of each sender in memory. Map the port the devices send to,
usually 514, onto it:

```yaml
    environment:
      PROBEGLASS_SYSLOG_LISTEN: ":5514"
    ports:
      - "514:5514/udp"
      - "514:5514/tcp"
```

| Option | Type | Default | Meaning |
|---|---|---|---|
| `severity` | string | `err` | A message at this severity or worse is a problem; `none` switches it off |
| `match` | string | — | A message matching this pattern is a problem (case-insensitive), e.g. `link down\|disk failure` |
| `recover` | string | — | A message matching this pattern after a problem clears it at once |
| `hold` | int | `15` | Minutes the sensor stays down after the last problem (1–1440) |
| `silence` | int | `0` | No message at all for this many minutes is a problem too; `0` switches it off |

Each run on the sensor's interval looks at what the receiver kept, so outages,
alerts, reminders and uptime work the same as for any other sensor. The message
quotes the message that made it go down.

The receiver keeps messages in memory only: after a restart the sensor starts
from nothing, and with `silence` set it waits a whole silence period before it
calls a quiet device a problem.

## `duplicati` {#duplicati}

Target: the address of a Duplicati server, version 2.1 or later, such as
`http://nas:8200`.

| Option | Type | Default | Meaning |
|---|---|---|---|
| `password` | secret | — | The web interface password |
| `preauth_token` | secret | — | A token set on the server with `--webservice-pre-auth-tokens`, instead of the password |
| `job` | string | — | Only this backup job, by name; empty for every job |
| `max_age` | int | `0` | A job is overdue after this many hours; `0` takes it from the job's schedule |
| `server_errors` | bool | `true` | An error the server itself reports is a problem |
| `insecure_skip_verify` | bool | `false` | Accept a self-signed certificate |

Every job is judged on its own. A job is down when its last finished run is older
than its schedule allows — the repeat interval plus a tenth, at least two hours —
or older than `max_age`; when its last run failed; or when it never finished one.
The message names each job in trouble and why.

The token is the better way in: it keeps the password out of ProbeGlass, and the
server can withdraw it without changing the password anyone types.

The sensor's window shows a card per job — last backup, duration, files, source
and stored size, versions, schedule — with a strip of recent runs, their sizes and
durations, and a table of every run with its warnings and errors, read from the
job's log and kept for 400 runs. On the dashboard a Duplicati sensor draws one line
per job with its last 20 runs.

Pointing a Duplicati job at ProbeGlass's own [scheduled
backups](/operations/backup.md#scheduled-backups) in `<data>/backups` takes them off
the machine.

## `nut` {#nut}

Target: a [Network UPS Tools](https://networkupstools.org/) server — `upsd`, port
3493 — as `ups@host`, `host:port` or just the host, in which case the first UPS it
lists is used.

| Option | Type | Default | Meaning |
|---|---|---|---|
| `ups` | string | — | The UPS name on the server, instead of the `ups@` in the target |
| `nut_user` | string | — | A `upsd` user, only if the server wants a login to read |
| `nut_password` | secret | — | Its password |
| `min_charge` | int | `0` | A charge below this percentage is a problem; `0` switches it off |
| `min_runtime` | int | `0` | A runtime below this many minutes is a problem; `0` switches it off |
| `ignore_on_battery` | bool | `false` | A power cut alone is not a problem; a low battery still is |

A power cut (the UPS on battery), a low battery, an overload, a battery that needs
replacing, an output that is off or a forced shutdown is a problem. The message
reads like `2U_1500VA_230V: on mains · battery 100% · runtime 42 min · load 18%`.

Each probe also stores the UPS's numbers — charge, runtime, load, watts, input and
output voltage, frequency, battery voltage and temperature, whichever it reports.
The sensor's window is an overview of the UPS rather than a latency chart: its
state, charge, runtime and load; panels for power and for the device, with model,
serial, rated power and the last self-test; every variable it reports; and charts
of charge and load, runtime, power and voltage, with power cuts shaded. The charts
reach back as far as the [raw probes are kept](/concepts/history.md). On the
dashboard the card shows charge and load as bars.

The UPS itself usually hangs on USB from one machine, which runs NUT. Some UPSes,
such as the UniFi UPS models, run a NUT server of their own.

```yaml
- name: UPS
  type: nut
  target: ups@nas
  interval: 60s
  options:
    min_runtime: 10
```

## `mos` {#mos}

Target: the address of a NAS running [MOS](https://mos-official.net/) — a host,
`host:port`, or either with `http://` or `https://` in front. The sensor reads the
storage from the NAS's own API under `/api/v1` and says what it found in one
sentence: `4 disks · hottest 41 °C · SMART ok · system 35 °C · 38 W · 2/2 pools
mounted (sdb sleeping)`.

Create the token in MOS first, under **Settings → Token → MOS Admin API Token**.

| Option | Type | Default | Meaning |
|---|---|---|---|
| `token` | secret | — | The admin API token; required |
| `disks` | bool | `true` | The disks' live temperatures |
| `smart` | bool | `true` | Each disk's SMART status, reported errors and power-on hours |
| `temperature` | bool | `false` | The temperature sensors mapped in MOS; the highest one is reported |
| `power` | bool | `false` | The power sensors mapped in MOS, added up |
| `pools` | bool | `false` | Whether every pool is mounted |

At least one of the five areas has to stay on.

**A sleeping disk is never woken.** It is named in the message and has no readings
until it is awake again. A hard disk in a USB case or a hot-swap bay is watched like
any other; sticks and cards, the boot stick among them, are left out.

What brings the sensor down:

- a disk whose SMART status is failed or carries a warning
- a pool that is not mounted
- a disk list or a pool list that cannot be read
- a token MOS refuses; the message says so
- mapped sensors that cannot be read, when they are all the sensor watches

Reported disk errors, a disk without SMART data and mapped sensors that are missing
are only noted in the message. No temperature is a failure on its own: there is no
limit to set.

:::warning The token travels in the clear over HTTP
Without a scheme the sensor speaks plain HTTP, which sends the admin token
unencrypted, so keep that to a network you trust. With `https://` the certificate
has to be one the container trusts; this type has no option to accept a self-signed
one.
:::

<img
  src={require('@site/static/img/sensor-mos.png').default}
  alt="The window of a MOS sensor: four disks and two mounted pools at the top, then a table of the disks with state, temperature, SMART, errors and power-on hours, one of them asleep, and a table of the pools with their usage."
  width="1600"
/>

*The window lists every disk and pool, the sleeping ones included, and charts
temperatures, power draw and reported errors below them.*

```yaml
- name: NAS storage
  type: mos
  target: nas.local
  interval: 5m
  timeout: 30s
  options:
    token: "..."
    temperature: true
    power: true
    pools: true
```

The dashboard suggests this interval and timeout. A sensor in the file that leaves
them out gets the usual 60 and 10 seconds.

<details>
<summary>The numbers each probe stores</summary>

They are what the charts are drawn from, and
[`GET /api/sensors/{id}/metrics`](/reference/api.md) returns them.

| Metric | Meaning |
|---|---|
| `temp` | Hottest disk, °C |
| `sys_temp` | Hottest mapped temperature sensor, °C |
| `power` | Sum of the mapped power sensors |
| `errors` | Sum of the errors the disks report |
| `power_on_hours` | Hours of the longest-running disk |
| `smart_failed`, `smart_warning` | `1` when a disk failed or warned, else `0` |
| `pool_problem` | `1` when a pool is not mounted, else `0` |

</details>

## `speedtest` {#speedtest}

Target: `cloudflare` for Cloudflare's public speed test, or the address of a
[LibreSpeed](https://github.com/librespeed/speedtest) server such as
`http://speedtest.lan`. A server at home measures the network up to it; one outside
measures the internet connection.

| Option | Type | Default | Meaning |
|---|---|---|---|
| `min_download` | number | — | A slower download is a problem, in Mbit/s |
| `min_upload` | number | — | A slower upload is a problem, in Mbit/s |
| `max_ping` | number | — | A higher ping is a problem, in milliseconds |
| `download_mb` | number | `25` | The most one test downloads, up to 1000; `0` leaves the download out |
| `upload_mb` | number | `10` | The most one test uploads, up to 1000; `0` leaves the upload out |
| `insecure_skip_verify` | bool | `false` | Accept a self-signed certificate, for a LibreSpeed server |

:::warning A speed test moves real data
With the defaults one test costs up to 35 MB. At the six hours the dashboard
suggests that is about 140 MB a day and 4 GB a month; the sensor's window shows the
figure for your settings.
:::

What keeps the cost down:

- The shortest interval is 15 minutes. In a configuration file, set `interval`
  yourself: the general default of a minute is refused.
- Each direction stops after ten seconds, so a slow line uses less than the budget.
- Only one speed test runs at a time; a second one waits for it.
- A restart, or an edit of the sensor, does not repeat a test that is younger than
  the interval. **Run now** and the editor's **Test** button do run one.

A line faster than about 500 Mbit/s is through 25 MB before it has settled; give it
`download_mb: 100` or more. The ping is the round trip of a small HTTP request on an
open connection, so it reads a little higher than ICMP. With `retries` above 1 the
alert waits for that many further tests, each a whole interval later.

<img
  src={require('@site/static/img/sensor-speedtest.png').default}
  alt="The window of a speed test sensor: the limits that raise an alarm, a chart of download and upload over a day, a chart of ping and jitter, and the availability."
  width="1600"
/>

*Download, upload, ping and jitter over time. These readings are kept for as long as
[`retention.hourly`](/configuration/index.md#retention), 90 days unless you change
it, not only for the seven days of other sensors' readings.*

Cloudflare sees your public address with every test, as it does when you open its
speed test page, and may limit how often it answers. A LibreSpeed server of your own
has no such limit.

```yaml
- name: Internet
  type: speedtest
  target: cloudflare
  interval: 6h
  timeout: 60s
  options:
    min_download: 80
    min_upload: 30
    max_ping: 50
```

## Validation {#validation}

Every engine validates its own target and options, and the server runs the same
validation when you save. The **Test** button in the sensor form additionally
probes once and shows you the real latency, status code, and message.

A malformed option does not fail the sensor silently.

<details>
<summary>What happens to an option of the wrong type</summary>

Options are read through typed accessors that fall back to the default for
anything missing or of the wrong type, so a sensor saved by an older version
keeps working — a `count` that arrives as a string becomes the default rather
than becoming zero. Anything that is a genuine configuration error is reported
at the point you can fix it.

</details>

## Sensors from the configuration file {#sensors-from-the-configuration-file}

A sensor declared in the YAML configuration is marked **managed** in the UI: its
edit, pause, reorder, and delete buttons are disabled, because the file wins.
It is re-applied on every start, so a rebuild from zero restores the whole
monitoring setup in seconds. See
[Declarative sensors and channels](/configuration/file.md#declarative-sensors-and-channels).
