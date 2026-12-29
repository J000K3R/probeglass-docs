---
title: Log messages
sidebar_label: Log messages
description: How to read the container log, how to change its format, and what to do about each warning and error it links to this page for.
---

# Log messages

```bash
docker logs probeglass --tail 50
```

Every event is one line: the time, the level, what happened and the details.
Warnings are marked 🟡 and errors 🔴, and under each of them is what to do and a
link to its section on this page.

```
2026-12-29 01:00:11     INFO   starting probeglass  version=@VERSION@ listen=:8080 data_dir=/data config="" database=/data/probeglass.db uid=500 gid=500
2026-12-29 01:00:11     INFO   dashboard listening  url=http://localhost:8080
2026-12-29 01:00:11  🟢 OK     ProbeGlass is running. Nothing went wrong while starting.
2026-12-29 01:04:52  🔴 ERROR  alert delivery failed: dial tcp: i/o timeout  channel=Mail type=email sensor=NAS event=down
                               ↳ What to do: This alert did not arrive. Check the channel's address …
                               ↳ Docs: https://docs.probeglass.dev/dev/operations/log-messages#alert-delivery
```

Requests that only read and work are not listed, because an open dashboard sends them
all day. Changes, refused requests and downloads of the configuration are.

To see only the trouble:

```bash
docker logs probeglass 2>&1 | grep -A2 -E '🔴|🟡'
```

Times are in the container's time zone, which is UTC unless `TZ` is set.

## Changing the format {#format}

| Variable | Values | |
|---|---|---|
| `PROBEGLASS_LOG_FORMAT` | `text`, `logfmt`, `json` | `text` is the format above. `logfmt` is one `level=INFO msg=…` line per event, which is what `text` was up to 0.7.0. `json` is for a log collector |
| `PROBEGLASS_LOG_LEVEL` | `debug`, `info`, `warn`, `error` | `warn` leaves only warnings and errors. `debug` adds every request that only reads: pages, the lists an open dashboard loads, health checks |
| `PROBEGLASS_LOG_COLOUR` | `auto`, `always`, `never` | `auto` uses colours only on a terminal. With `docker logs` in a terminal, `always` works too |
| `PROBEGLASS_LOG_LANGUAGE` | `auto`, `en`, `de` | The language of the advice. `auto` is the one the first administrator uses the dashboard in |
| `PROBEGLASS_LOG_HINTS` | `true`, `false` | The two lines under a warning or an error |

The last three only affect `text`. The same settings exist in the
[configuration file](/configuration/file.md) as `log_format` and so on.

## ProbeGlass does not start

### The start failed {#startup}

The line names the reason after `probeglass:`. If it is not one of the sections
below, [The container starts and stops again](/operations/troubleshooting.md#the-container-starts-and-stops-again)
goes through it step by step.

### A setting is wrong {#configuration}

The line names the setting, or the sensor, channel or site in the configuration
file, and what is allowed. Correct it and restart the container. A key that does
not exist is an error as well, so check the spelling against
[The configuration file](/configuration/file.md) and
[Environment variables](/configuration/environment.md).

### The port is in use {#port-in-use}

Another program, often a second ProbeGlass, already listens on the port. See
[Port already in use](/operations/troubleshooting.md#port-already-in-use).

### PUID, PGID or UMASK {#container-user}

ProbeGlass starts as root, takes over its data folder and then becomes
`PUID:PGID`. The three values have to be plain numbers, and `UMASK` belongs in
quotes in a compose file. If the log says that they are ignored, the container was
started with `--user` or `user:`; remove that. See
[Privileges](/concepts/security.md#privileges).

### The Docker socket cannot be used {#docker-socket}

The Docker socket is mounted, but ProbeGlass may not open it, so Docker sensors will
fail. ProbeGlass keeps the socket's group on its own; that does not help when the
group has no write access to the socket, or when the container runs in a user
namespace that does not know the group. On the host, `ls -ln /var/run/docker.sock`
should start with `srw-rw----`. If no sensor watches containers, remove the mount. See
[The Docker socket is root on the host](/concepts/security.md#docker-socket).

## Database and disk

### The database cannot be opened or written {#database-access}

ProbeGlass is not allowed to write to its data folder, or the folder is mounted
read-only. The usual cause is the owner of the folder on the host. See
[The container starts and stops again](/operations/troubleshooting.md#the-container-starts-and-stops-again).

### The database is locked {#database-locked}

Another process holds the database file. Make sure that only one container uses
the data folder and that it is on a local disk rather than a network share. See
[The database is locked](/operations/troubleshooting.md#the-database-is-locked-or-a-request-hangs).

### The database is damaged {#database-damaged}

The file is not a readable database any more, for example after a disk failure.
Stop the container, keep a copy of the data folder, and
[restore a backup](/operations/backup.md#restoring).

### The disk is full {#disk-full}

Nothing can be stored until there is space again. Check with `df -h` on the host
where the data folder is, free some space and restart the container. How much
ProbeGlass itself needs is under [Sizing](/operations/backup.md#sizing).

### The scratch folder {#scratch-folder}

ProbeGlass could not create `tmp` in its data folder and uses `/tmp` instead. It
keeps working, but large clean-ups may run out of space there. Check that the data
folder is writable.

### Something could not be stored or read {#database}

A single write or read failed, and the line says which. Once is usually harmless.
If it repeats, check the free space and the disk, and run
[`doctor`](/reference/cli.md#doctor).

## Alerts and reports

### An alert was not delivered {#alert-delivery}

The text after `alert delivery failed:` is the answer of the mail server or the
service, and `channel=` names the channel. Check its address and credentials and
use **Send test** under **Alerts**. See
[Alerts do not arrive](/operations/troubleshooting.md#alerts-do-not-arrive).

### The weekly report was not sent {#weekly-report}

Check that the report has a channel and that this channel delivers a test message.
See [Weekly report](/concepts/alerts.md#weekly-report).

### The syslog receiver did not start {#syslog-port}

Everything else keeps running, but no syslog messages arrive. Check that
`PROBEGLASS_SYSLOG_LISTEN` is an address such as `:5514` and that no other program
uses the port. See [syslog sensors](/concepts/sensors.md#syslog).

## Backups {#backup}

A backup was not written, an old one could not be deleted, or a download broke
off. Check the free space and that `backups` in the data folder is writable, then
make one by hand. See [Scheduled backups](/operations/backup.md#scheduled-backups).

## Accounts

### Sign-in is locked for a while {#sign-in-locked}

Somebody entered a wrong password or code too often. If it was you, wait; the lock
ends by itself. If it was not, look at the address in the line. See
[Guessing is slowed down](/concepts/security.md#throttling).

### There is no account yet {#no-account}

This is normal on a new installation. Open the web interface and create the first
account. See [First run](/getting-started/install.md#first-run).

## Requests

### A request was slow {#slow-request}

A request took more than ten seconds, usually because the disk was busy or
sleeping. The hint in the line says where to look first. See
[The database is locked, or a request hangs](/operations/troubleshooting.md#the-database-is-locked-or-a-request-hangs).

### A device or service was slow to answer {#slow-answer}

ProbeGlass waited more than ten seconds for something it asked: a UPS whose window was
opened, a probe or a test message sent by hand, or an icon from the internet. It says
nothing about the disk or the database. Check that the other side is switched on and
reachable from the container. A speed test started by hand takes this long by nature.

### A request failed {#request-failed}

The dashboard could not load or save something. The end of the first line has the
cause, and `message=` is what the browser was shown.

## Anything else {#internal}

ProbeGlass keeps running, but this should not happen. If it repeats, please
[open an issue](https://github.com/j000k3r/probeglass/issues) with the line and the
version. Look through the line first and remove names and addresses you do not want
to publish.
