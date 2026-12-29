---
title: Security
sidebar_label: Security
description: The authentication model, how secrets are kept out of the API and the logs, and the deliberate choices that make this safe on a home LAN.
---

# Security

ProbeGlass is a homelab tool, and its security model is built for that: it
assumes a trusted network and an untrusted browser, and it is explicit about what
it does and does not protect.

## Accounts {#accounts}

ProbeGlass has accounts. A fresh install asks for a **username and a
password**, and that first account is an administrator. Everything after that —
more people, their roles, their second factor — is managed under
**Settings → Access → Users**.

<img
  src={require('@site/static/img/login.png').default}
  alt="The sign-in screen: the ProbeGlass mark, a username field, a password field and a Sign in button."
  width="1600"
/>

### Invitations {#invitations}

Instead of choosing a password for somebody, an administrator makes an
**invitation** under **Settings → Access → Users**: a one-time link with a role, a
note, and a validity of 1, 7 or 30 days. The person opens it, picks their own
username and password, and is signed in.

The link is shown once and stored only as a digest. The secret part lives in the
address's fragment, after the `#`, so it never reaches a server log or a proxy. It
works exactly once, can be withdrawn while unused, and the list says who used each
link and when. The public steps of accepting it are throttled like a sign-in.

The user list also shows when each account was last active, not only when it last
signed in.

### Roles

Three roles, and the difference between them is what they may *change*. What they
may *read* is the same, except for anything that can be a key:

| Role | May |
|---|---|
| **Viewer** | read everything: the dashboard, history, incidents, channels, settings — and change its own appearance, language and password |
| **Operator** | and acknowledge and un-acknowledge incidents, run a check on demand, pause and resume a sensor, run the doctor |
| **Admin** | and create, edit and delete sensors and channels, rotate the API key, manage accounts, and remove the sample data |

Stored credentials are masked for everybody. The values of a sensor's own request
headers, a password inside an address (`http://user:password@host`) and the address
of a webhook are shown to administrators only, because only they edit them.

Every request re-reads the account row, so a role change, a disabled account or a
deleted account takes effect on the **next request** — not on the next sign-in.
There is no cache to wait out, and "disable this account" is a statement about
what happens now rather than about what happens in a month.

Two rules protect an installation from locking itself out, and both live in the
store rather than in a handler, so a direct API call meets them too: the **last
active administrator** cannot be deleted, demoted or disabled, and **nobody can
delete or disable themselves**.

### Passwords

Hashed with bcrypt at cost 12. The plaintext is never stored, never logged, and
never returned by any endpoint. Failed sign-ins are throttled, with lockouts that
grow longer each time; see [Guessing is slowed down](#throttling).

`POST /api/setup` runs exactly once, and only while there are no accounts at all.
Once one exists the endpoint refuses — there is no "set the password again" path
over HTTP, because that would be a way in for anyone who can reach the port.

There is no password recovery. If you lose it, see the note in
[Installation](/getting-started/install.md#first-run).

Changing your own password signs out your other sessions and leaves everyone
else's alone: it is your account, not the installation's.

### Two-factor authentication

Available per account, set up under **Settings → Access**: scan the QR code with
any TOTP app, confirm with a code, and the account is protected. The parameters
are the ordinary ones — HMAC-SHA1, six digits, a thirty-second step, ±1 step of
drift — so every authenticator app works.

```
<img src={require('@site/static/img/two-factor.png').default} alt="Enrolling a second factor: the QR code, the secret in text and the confirmation field." width="900">
```

A code that has been used is not accepted a second time. Without that rule a code
read over somebody's shoulder, or from a screenshot, would stay valid for the
rest of its thirty seconds.

**Recovery codes.** Enrolling hands you eight one-time codes, shown exactly once:

```
<img src={require('@site/static/img/recovery-codes.png').default} alt="Eight one-time recovery codes with a button to copy all of them." width="900">
```

Write them down or put them somewhere safe before closing the dialog — these are
the only copies and they cannot be shown again. A code is sixteen characters in
four groups, and it is stored as a SHA-256 hash rather than a bcrypt one. That is
deliberate and it costs nothing: the code is eighty bits taken straight from the
kernel, so there is no guessable password for a slow hash to defend, while eight
bcrypt comparisons on every recovery sign-in would add two seconds to protect
nothing. Each code works once: using one marks it used, and the account page then
says how many are left. Losing them is not fatal; generating a new set under
**Settings → Access** invalidates the old one.

An administrator can also reset somebody's password from **Settings → Access → Users**,
which signs that person out everywhere.

## Authentication {#authentication}

Two ways in:

**Session cookie.** `probeglass_session`, whose value names the account it
belongs to and is signed with a secret generated on first start. `HttpOnly`,
`SameSite=Strict`, and `Secure` whenever the request arrived over HTTPS — either
directly or through a reverse proxy that sets `X-Forwarded-Proto: https`. A
homelab reached over plain HTTP gets the cookie without `Secure`, because a
browser silently refuses to send a `Secure` cookie on an HTTP origin, which
presents as "the password works but nothing happens".

:::note
Behind a TLS proxy, send `X-Forwarded-Proto: https` so the cookie is marked
`Secure`; without the header it still works, but the cookie is then allowed over
plain HTTP as well. Either way, keep the dashboard on a trusted VLAN if the LAN
itself is not trusted, and reach it only over HTTPS when it is not local. See
[Running behind a reverse proxy](/operations/reverse-proxy.md).
:::

**API key.** A generated key sent as `X-API-Key: …` or
`Authorization: Bearer …`. Intended for scripts, cron jobs, and Home Assistant.
Generate, rotate, and remove it under **Settings → Access → API key**. Rotating
invalidates the old key immediately.

:::warning
The key has **no account behind it, and it is an administrator.** That is the
whole point — a script has to be able to create a sensor — and it means the key
is worth exactly as much as an administrator's session, with one exception: a
disabled account is locked out at once, and the key is not tied to an account and
so is not affected by any of that. Treat it like a root password: in a secret
store, not in a shell history, and rotated when anyone who had it leaves.
:::

**Read-only keys.** Named keys that can read what a viewer can read and can
**change nothing**: every write with one is refused, the viewer's own preferences
included. They are for a wall display, Home Assistant or a script that only looks,
so none of them has to hold the administrator's key. Each is shown once, stored
only as a SHA-256 digest, and revoked on its own under **Settings → Access →
Read-only keys**. See [Read-only keys](/reference/api.md#read-only-keys).

**Metrics token.** A second generated credential, and a much smaller one: it can
read `GET /metrics` and nothing else. A Prometheus scraper is another program
reading the installation on a schedule, and handing it the API key would also hand
it every write route. Generate, rotate and remove it under **Settings →
Monitoring → Metrics**. It opens no `/api/` route; see [Metrics](/operations/metrics.md).

### Guessing is slowed down {#throttling}

Every sign-in attempt is counted three ways, and each count locks out on its
own:

| What is counted | Allowed failures | Locked out for |
| --- | --- | --- |
| The client address (password, invitation codes) | 5 per minute | 1 minute, then 2, 4, 8 … up to 1 hour |
| The username tried, from any address | 10 per 15 minutes | 15 minutes, then 30, then 1 hour |
| The six-digit code of one account | 5 per minute | 1 minute, then 2, 4, 8 … up to 1 hour |

- **Waiting does not reset it.** Each lockout is twice the one before, and the
  count is kept for a day after the last failure. A correct sign-in clears it.
- **A made-up username is counted like a real one,** so a lockout tells nobody
  which names exist. The answer to a wrong name and a wrong password is the same
  too, and takes as long.
- **Changing address does not help** against one account: the username has a
  count of its own. The price is that somebody guessing at your name can lock
  you out for up to an hour; it is logged with the address it came from.
- **Behind a reverse proxy,** set [`trust_proxy`](/operations/reverse-proxy.md) so
  the real client address is counted rather than the proxy's.
- With a lockout the answer is `429 Too Many Requests` and a `Retry-After`
  header. Every lockout is a warning in the log.

### Cross-site protection

Cookie-authenticated **writes** are additionally checked against `Origin`,
falling back to `Referer`, and must match the host the request arrived at. With
`SameSite=Strict` on the cookie, that closes the two ways a page on another site
could try to drive the API.

Requests with no `Origin` header at all — curl, a script, a cron job — pass the
sensor. They carry no ambient cookie, so there is no confused-deputy problem to
solve, and they are already covered by the API key.

## Secrets {#secrets}

Credentials are the thing a monitoring tool is most likely to leak, because it
holds a lot of them: chat bot tokens, webhook URLs with embedded secrets, HMAC
keys, and the dashboard password.

**They never leave the server.** A channel's fields carry a `Secret` flag in the
server's own definition of that channel type. On the way out, every field so
flagged is replaced with a marker. The UI shows the marker; a request that sends
the marker back keeps the stored value rather than overwriting the credential
with the literal string. A channel can therefore be edited without retyping its
token — and the token is never in an HTTP response, so it is never in a browser
cache, a proxy log, or a screenshot.

:::note
One exception, and it is a deliberate one: `GET /api/settings` returns the **API
key** in clear text to an administrator, because the Settings screen has to
display it. It is left out entirely for anyone below that, so a viewer is never
handed a credential they cannot use — but it does mean an administrator's session
cookie is worth an API key, and that a screenshot of the Settings tab taken by an
administrator is a credential.
:::

**They are stripped from errors.** The Telegram API puts the bot token in the URL
of every request, so a naive `%v` on a failed request prints it. The Telegram
sender removes the token from error messages before they reach a log line or the
UI. Bot tokens end up in bug reports and pasted into chat rooms more often than
anyone would like.

**The image is minimal.** Distroless, no shell, no package manager. There is no
interpreter in the container to pivot to, and `docker exec ... sh` does not work because
there is no shell.

## Privileges: root for a moment, then never again {#privileges}

The container starts as **root** and stops being root before it opens the database or
binds a port. That is a decision with a real cost, so it is written out here rather than
left in a Dockerfile comment.

**Why it is necessary.** The data directory is normally a bind mount, and on the hosts
ProbeGlass is installed on — the MOS Hub, and anything with a template that mounts an
appdata folder — the *platform* creates that folder, as root, before the container starts.
A process that is not root cannot write in it, and cannot repair it either: only root may
change who owns a file. Every comparable image on those hosts starts as root, claims its
folder and drops; that is the whole reason their installs work without a `chown`, and why
ProbeGlass's first install used to need one.

**What root is used for**, in this order, before anything else happens: `umask` is set to
`UMASK`; the data directory is created if it is missing; the directory and its contents are
`lchown`ed to `PUID:PGID` (`lchown`, so a symlink planted in that folder cannot point the
chown at `/etc/shadow`); then `setgroups`, `setgid` and `setuid` make the process that user,
and `geteuid` is checked afterwards. If the change did not take, the daemon exits rather
than continue as root.

**What it costs.** For those few milliseconds the process is root. Nothing has been read
from the network, no request has arrived, and no path has come from a request — the data
directory is the one from the configuration — so what is reachable in that window is the
startup code itself. That is small, and it is not zero, and pretending otherwise would be
the kind of reassurance this page exists to avoid.

**Afterwards it is permanent.** A privileged `setuid` sets the saved uid too, so nothing
running later — including ProbeGlass's own code — can return to root. Go applies `setuid`
to every OS thread, so no thread is left behind as root either. `CAP_NET_RAW`, which ICMP
ping needs, is deliberately carried across the drop; if that fails, the daemon logs which
capability it lost and keeps running, because a ping sensor that falls back is a smaller
problem than a watchdog that refuses to start.

**The knobs are `PUID`, `PGID` and `UMASK`** — 500, 500 and 022 by default, the identity
every other image on those hosts uses. They have no effect when the container does not
start as root: with `--user`, with `user:` in compose, or on a rootless runtime, the daemon
says in one log line that they are being ignored rather than applying them in silence.
`PUID=0` keeps root for the whole run: supported, logged loudly, and not recommended,
because it gives up the property that everything a sensor or a request can reach runs
unprivileged.

**If you would rather it never be root at all**, start it with `--user 500:500` and give
the folder to that user yourself, once. The daemon then runs unprivileged from the first
instruction, and logs that `PUID`, `PGID` and `UMASK` cannot take effect — which is true.

`no-new-privileges: true`, as in the example compose file, does not get in the way: it
forbids *gaining* privileges, not giving them away.

## The backup file carries secrets in the clear {#backup-secrets}

:::tip Encrypt it
With a passphrase under **Settings → Backup → Encryption** every backup is
sealed with AES-256-GCM (key from scrypt) and none of what follows is readable
without it. See [Encryption](/operations/backup.md#encryption).
:::

**Settings → Backup** writes the installation into one JSON document: the
settings, the sites, the sensors, the channels and the accounts, plus the history
if you ask for it. That document names every secret the installation holds.

| In the file, in clear text |
|---|
| every account's password hash, TOTP secret and recovery-code hashes |
| the **API key** |
| every channel's credentials: the Telegram bot token, the Discord and Slack webhook URLs, the Matrix access token, the ntfy token, a webhook's HMAC secret |
| the community string of every SNMP sensor |
| the map's tile URL |

This is the one place where a stored secret is written out **unmasked**, and the
reason is the same reason the masking exists at all. Everywhere else a secret is
replaced on the way out with `__stored__`, so that a channel's token never reaches
a browser that already holds the channel. A backup written that way would restore
a channel whose token reads `__stored__`: the file would import cleanly, the
channel would appear under the right name with the right type, and it would fail
to send anything — which nobody would notice until the first outage, the exact
moment the backup was taken for. **A backup with masked credentials is not a
backup.** So the secrets travel, the panel that produces the file says so in the
same words, and this page says so here.

What ProbeGlass does about it:

- **Both directions are administrator-only.** Only an admin can download the file
  or restore one. A viewer and an operator cannot obtain any of this over the API.
- **The download can only ever become a file.** It is served as
  `application/json` with `Content-Disposition: attachment` and
  `X-Content-Type-Options: nosniff`, so a browser saves it rather than rendering
  it, and cannot be persuaded to run it as a page or a script. The filename is
  built on the server from a constant and the date — never from the request. The
  response is marked `Cache-Control: no-store`.
- **Nothing you send becomes part of the file.** It is assembled table by table
  from the server's own structures and streamed straight out.
- **The contents never reach a log line.** `backup exported` and
  `backup restored` record how many rows of each table moved and nothing else —
  the same rule the Telegram bot token already follows, where the URL holding it is
  never logged.
- **A restore looks before it writes.** The format marker and the format and
  schema versions are checked first. A file that is not a ProbeGlass backup, or
  one written by a newer version, is refused with a message saying why, and nothing
  is touched.
- **A restore takes a safety copy first.** A byte-exact `VACUUM INTO` copy is
  written beside the database before anything is replaced, and a restore whose
  safety copy fails does not go ahead. That copy is the way back if the file turns
  out to lock you out.

:::warning
Treat the backup file exactly as you treat the database file itself: not in a
chat, not in an issue, not in a ticket, not in a cloud drive you do not control,
and not in a git repository. If one leaks, everything in it is compromised at once
— rotate the API key, rotate each channel's token, and have everyone change their
password and re-enrol their second factor.
:::

Two more things the file carries that are easy to overlook:

- **The session epochs come with it.** A session names the account it belongs to
  and an epoch, and the epoch is in the backup like everything else. Restoring a
  *newer* backup into an *older* database therefore brings back sessions that were
  signed out in between. "Sign out everywhere" is not a defence against a file
  somebody already holds.
- **Restoring a file from a different installation overwrites by name.** Sensors,
  sites and channels are matched by name, because a name is what a sensor is in
  this program — the same name in another installation is a different thing that
  happens to be called the same. Restore into a fresh data directory unless you
  mean to replace what is there.

## The Docker socket is root on the host {#docker-socket}

Docker container sensors read the Docker Engine API over `/var/run/docker.sock`.
That socket is the daemon's control channel, not a monitoring API with a
monitoring-shaped permission model: anyone who can talk to it can ask the daemon
to start a container with the host's root filesystem mounted inside it. Mounting
the socket into a container is, in practice, the same as giving that container
root on the host.

It is stated this plainly because it is a decision to make knowingly. ProbeGlass
itself is careful with it:

- The prober makes **one GET per probe**, `GET /containers/{target}/json`, and
  reads the container's name, state and restart count. It never starts, stops,
  restarts, removes or execs into anything.
- It speaks HTTP over the socket with the Go standard library. There is no Docker
  client library in the dependency tree that could reach further by accident, and
  no code path that picks the HTTP method.
- A missing or unreadable socket is a probe failure with a message that says which
  of the two it is. There is no fallback.
- It keeps the socket's group when it gives up root, because the socket is closed to
  it otherwise. That happens only when `/var/run/docker.sock` was itself mounted into
  the container, and the log names the group. On a host without a docker group that is
  group 0; ProbeGlass still runs as `PUID` and holds none of root's capabilities. To
  take the access back, remove the mount.

What that does not buy you:

- A read-only mount (`:ro`) does not restrict what can be sent over a socket you
  can already open.
- The socket raises what a compromise is worth. An administrator session or the
  API key can already rewrite the configuration; with the socket mounted, code
  running inside the container also reaches the host.
- The prober's restraint is a property of this program. Another process in the
  same namespace is not bound by it.

So: mount it if you want to watch containers, leave it out otherwise, and if you
want the middle ground, put a socket proxy in front that allows only the read
endpoints. The `docker-compose.yml` in the repository carries the plain mount
commented out with the same warning, so switching it on is a deliberate edit
rather than something you inherit by copying the file.

## SNMP v2c sends the community in clear text {#snmp-v2c}

SNMP sensors speak v1, v2c and v3. **v2c has no authentication at all**: the
community string — `public` by default, and a shared secret wherever it is set to
anything else — travels in the clear in every packet, and the answer is neither
signed nor encrypted. Anyone on the path can read it, and anyone holding it can ask
the agent whatever its own access list allows. v1 is older still and has the same
problem.

**Version 3 is the answer to this, and the sensor supports it.** A v3 sensor has a
user name and a security level: `noAuthNoPriv` proves nothing, `authNoPriv` proves
who is asking, and `authPriv` also encrypts the request and the answer. Its
authentication and privacy passphrases are treated as credentials exactly like a
community string.

:::warning
Use v2c sensors on a trusted network only. A homelab LAN is the intended place; a
routed, shared or wireless network is not. If the community matters, treat it as
compromised the moment it crosses one. Prefer v3 with `authPriv` wherever the
device supports it.
:::

Within that limit, ProbeGlass does the parts it can:

- The community and both v3 passphrases are credentials. They carry the `Secret`
  flag, so they are masked in the API like a bot token and never reach the UI, a
  stored result or a log line. The probe's message reports the OID and the value,
  never a credential.
- Nothing is written to the device. The prober issues one `GET` of one OID and
  never a `SET`, and it does not walk the MIB.
- Only what the operator asked for is read: one OID, judged against a substring or
  a numeric range the operator wrote down.

## The map draws itself, and fetches nothing by default {#map-tiles}

The map view draws the world out of the binary — coastlines, the water, the country,
district and province
borders, and the names of the countries, provinces, cities and towns, almost all of it
from public-domain datasets decoded
in the browser —
and **out of the box nothing about it leaves the machine**. No request is made to any
server to draw the map, so there is nobody to disclose anything to: not your IP address,
not your browser, and not the part of the world you are looking at. The daemon never
contacts a map server either, by default or otherwise.

**Two datasets on that map are not public domain, and they are the only obligation this
project passes on.** The district borders are Austria's and come from Statistik Austria
under **[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)**; the town names come
from GeoNames under the same licence, which asks to be
named when the work is shown. Everything else the map draws — Natural Earth's coastlines,
water, countries, provinces and city names — is public domain and asks for nothing.
Whoever runs a map with the Austrian districts or the GeoNames towns on it should name
Statistik Austria and GeoNames; the
same sentence is in `SECURITY.md` in the repository and in the header of
`internal/web/assets/districts.js` and `internal/web/assets/towns.js`, and it is also
why the Austrian source URL carries a year
and has to be kept up to date.

An administrator can still enter a raster-tile URL under **Settings → Look → Map**, and
that is a real decision with a real cost, so it is stated plainly rather than buried:
once a server is named, **the browser fetches tiles directly from it**. ProbeGlass
does not proxy them. Whoever runs that server then sees the **IP address** of the person
looking at the dashboard, their **browser's user agent**, and the **approximate part of
the map** they have panned to — which, on a dashboard folded by place, is close to
"where their homelab is". On a phone away from home that is a third party learning that
this dashboard exists.

**This is also why the default is no longer OpenStreetMap.** Their
[tile usage policy](https://operations.osmfoundation.org/policies/tiles/) does not permit
use by third-party applications, and their answer to one is not an error: it is an
`HTTP 200` carrying a picture that says the app is blocked. A dashboard that pointed
there was showing a block notice instead of a map, so the field starts empty — the
coastlines in the binary are what an installation with no tile server draws.

The empty field is the off switch, and it is the default: no tile server means no
request and no disclosure at all. That is the right trade for a homelab on a home
network *and* for a dashboard reachable from outside. Naming a server is a deliberate
act, and for anything beyond a homelab it is a server you run.

:::warning
If the map's subject is somebody else's infrastructure, or if the dashboard is
reachable from outside, **run a tile server inside your own network** and put its
address under **Settings → Look → Map**. The tiles then never leave your network, and the
dashboard's content security policy does not need to be widened at all — the
server is same-origin, which `'self'` already covers.
:::

What that does not protect you from: the tile server's own logs, once you have named
one; anything else served from that origin, since the policy allows the origin you
name; and the coarseness of the bundled data — the 1:10m coastlines and water are
simplified to about 550 metres, which is under a pixel to about zoom 8 and visible
by about zoom 12, so a city is straight lines between distant points. The borders,
the districts and the names are the same kind of public data at their own scales, drawn
locally without a request either.

### How the tile origin reaches the content security policy {#csp-tiles}

The dashboard is served with a content security policy that restricts images to
`'self'` and `data:`. An address that is entered is appended to the policy's `img-src`,
because a remote tile server would otherwise be blocked **silently**: the map would
simply be empty, with nothing in the console pointing at the cause. With no address
entered there is nothing to append, so the policy names no third party at all — which is
the property that can be checked from outside the dashboard.

The origin is resolved **once** — at start-up, and again whenever the tile URL is
saved — and cached on the server rather than read from the database per request.
Saving a new tile URL therefore takes effect without a restart, clearing the field takes
the origin back out, and serving a page never costs a database read. A same-origin tile
URL adds nothing to the policy, because `'self'` already allows it.

Two consequences worth knowing:

- The policy permits the **origin**, not the exact URL. Point your tiles at a host
  that serves anything else and the browser may fetch that too — the same trust you
  extend to any server you name in a setting.
- The tile URL is an **installation-wide, administrator-only** setting, unlike the
  appearance preferences, which every account owns for itself. A viewer cannot
  point the map at a server of their choosing.

The URL is checked before it is stored: it must be `http` or `https`, and it must
contain `{z}`, `{x}` and `{y}`. A URL without them is refused rather than accepted
and quietly broken.

## Transport security, honestly {#transport-security-honestly}

Two settings exist because sometimes the certificate really is the problem:

- `insecure_skip_verify` on an HTTP or TCP sensor accepts self-signed
  certificates. It is **per sensor, off by default, never inferred and never
  global**. If you need it, you ask for it on that sensor, and the setting is
  visible in that sensor's own configuration.
- `cert_warn_days` does the opposite: it fails the sensor when the certificate is
  within N days of expiry, turning certificate renewal from a surprise into a
  scheduled task.

There is no global "ignore certificate errors" switch, because there should not
be one.

## What is not protected {#what-is-not-protected}

:::danger This is not ready for the internet
Everything below is a boundary of a version @VERSION@ installation, and taken together
they mean ProbeGlass must not be reachable from outside your own network yet. A
reverse proxy with TLS and an allowlist is for a LAN; it is not a way to publish
this. See [Running behind a reverse proxy](/operations/reverse-proxy.md) for the
detail and for what has to change first.
:::

To be clear about the boundaries:

- **The traffic is plain HTTP by default.** Anything on the network path can read
  it, including the session cookie after login.
- **The health endpoint is unauthenticated.** `GET /healthz` answers without a
  session, so a container orchestrator can use it. It returns a status and
  nothing else.
- **There is no multi-tenancy.** Several people can have accounts on one
  installation, with different roles — but they all see the same sensors, the same
  history and the same incidents. ProbeGlass assumes one homelab and one group of
  people who trust each other with it. Isolating two organisations from each other
  is a different product.
- **The database is not encrypted.** It is a SQLite file. If your threat model
  includes someone with the disk, use full-disk encryption.
- **Login rate limiting is per process and in memory.** A restart forgets
  every count, and a guesser who also knows the username can keep its owner
  locked out. See [Guessing is slowed down](#throttling).
- **The API key is a single string with no expiry and no scopes**, and it is an
  administrator. Use a read-only key for anything that only reads. See
  [Authentication](#authentication).

If any of those are wrong for your deployment, the first step is a reverse proxy
with TLS and an IP allowlist, which is two lines of nginx configuration — and the
second step, before anything is reachable from outside, is waiting for a version
that is meant for it. See [Running behind a reverse proxy](/operations/reverse-proxy.md).

## The security check and the audit log {#security-check}

**Settings → Security** (administrators only) has two panels.

**The security check** reads how this installation is run and set up and
says, point by point, what to change: whether the daemon runs as root or keeps
capabilities it does not need, whether the image is read-only, whether the
page came over HTTPS and from where, whether a reverse proxy is in front and
`trust_proxy` matches, which administrators have no second factor, whether
`PROBEGLASS_ADMIN_PASSWORD` is still set, the API key and unused read-only
keys, failed sign-ins and lockouts of the last day, backups and their
encryption, the Docker socket, sensors with certificate checks switched off,
SNMP sensors on `public`, alert channels that send over plain HTTP to the
internet, the public status page and map tiles from another server. It only
reads; nothing is changed.

### The audit log {#audit-log}

Every sign-in, every failed one, every lockout, every sign-out, every refused
request, every unknown API key and every change made through the API is
recorded: who, when, from which address, what and with what result. A
password, a token or a request body is never written into it. A person's own
theme and language are left out, since they change nothing for anybody else.
Entries are kept for 180 days, 50,000 at most. The panel has a search and a
filter for failed and refused attempts.

### The sign-in page warns about plain HTTP {#sign-in-warning}

When the sign-in page was loaded over plain HTTP from an address outside the
home network, it says so above the form: the password would travel in the
clear. On the LAN (private addresses, `.lan`, `.local`, a name without dots)
it stays quiet.

## How the code and the image are checked {#supply-chain}

- **On every push and pull request:** CodeQL, golangci-lint with gosec, the
  race detector, govulncheck (Go vulnerabilities the code can actually reach,
  standard library included) and a Grype scan of the finished image. A known,
  fixable high or critical vulnerability turns the build red. A pull request
  that adds a vulnerable module is stopped by dependency review.
- **Every Monday** the scans run again, because an advisory can appear
  without a single commit, together with the
  [OpenSSF Scorecard](https://scorecard.dev/viewer/?uri=github.com/J000K3R/probeglass).
- **Fuzzing:** the parsers of everything the network, a browser or an upload
  sends (scan answers, syslog, NUT, SNMP, the session cookie, the
  forwarded-for header, backup files) are fuzzed on every push and every
  Monday.
- **Nothing floats.** GitHub Actions run from a fixed commit and the base
  images from a fixed digest; Dependabot moves the pins. Workflows get a
  read-only token and ask per job for more.

### Verifying an image {#verify-image}

Every image, a release and `:dev` alike, carries a signed build provenance
attestation and a software bill of materials. With the GitHub CLI you can check
that an image was built by this repository, from which commit and by which
workflow:

```sh
gh attestation verify oci://ghcr.io/j000k3r/probeglass:@TAG@ -R J000K3R/probeglass
```

The list of everything inside the image, without pulling it:

```sh
docker buildx imagetools inspect ghcr.io/j000k3r/probeglass:@TAG@ --format '{{ json .SBOM }}'
```

## Reporting a vulnerability {#reporting-a-vulnerability}

Please do not open a public issue for a security problem. See
[SECURITY.md](https://github.com/j000k3r/probeglass/blob/main/SECURITY.md)
in the repository for how to report it privately.
