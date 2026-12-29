---
slug: /
title: ProbeGlass
sidebar_label: Introduction
sidebar_position: 1
hide_title: true
description: A small, self-hosted watchdog for your homelab — one binary, one SQLite file, a few megabytes of RAM.
---

import {Hero, Button, Tiles, Tile, Themes} from '@site/src/components/AppLook';

<Hero
  release="@VERSION@: knows your network, guards itself — a scan that names devices, encrypted backups, an audit log and a security check"
  releaseTo="/development/roadmap"
  title="Probe everything. Miss nothing."
  lede="Know when something in your homelab breaks. A small, self-hosted watchdog: one container, one SQLite file, a few megabytes of memory.">
  <Button to="/getting-started/install" primary>Install it</Button>
  <Button to="https://probeglass.dev/demo/">Try the demo</Button>
  <Button to="https://mos-official.net/de/apps.html?search=probeglass">Find it in the MOS Hub</Button>
</Hero>

<div className="cta-cards">

[![Open the live demo: the real dashboard in your browser, no install](/img/live-demo.svg)](https://probeglass.dev/demo/)
[![Install it from the MOS Hub: one click on MOS, nothing to prepare by hand](/img/mos-hub-card.svg)](https://mos-official.net/de/apps.html?search=probeglass)

</div>

**New here?** Watch [What is ProbeGlass?](https://youtu.be/onl3qld-LlU) on YouTube,
in under two minutes, or click through the [live demo](https://probeglass.dev/demo/).

<Tiles>
  <Tile to="/getting-started/install" icon="start" hue="blue" title="Getting started" chips={['Install', 'First sensor', 'Demo data']}>
    From one container to the first red lamp in a few minutes.
  </Tile>
  <Tile to="/concepts/sensors" icon="concepts" hue="green" title="Concepts" chips={['Sensors', 'History', 'Incidents']}>
    What a sensor is, what is kept, and when an outage opens.
  </Tile>
  <Tile to="/concepts/alerts" icon="alerts" hue="amber" title="Alerts" chips={['9 channels', 'Escalation']}>
    Where ProbeGlass tells you when something breaks.
  </Tile>
  <Tile to="/configuration/dashboard" icon="look" hue="violet" title="Dashboard and settings" chips={['8 themes', 'Views', 'Widgets']}>
    The look, the five views, and every setting on your account.
  </Tile>
  <Tile to="/configuration" icon="config" hue="teal" title="Configuration" chips={['YAML', 'Environment']}>
    Declare sensors, sites and channels in a file.
  </Tile>
  <Tile to="/operations/status-page" icon="status" hue="teal" title="Status page" chips={['Public link']}>
    A read-only page for the people who use the homelab.
  </Tile>
  <Tile to="/operations/backup" icon="ops" hue="rose" title="Operations" chips={['Backup', 'Upgrading', 'Metrics']}>
    Keep it running, keep it safe, keep it current.
  </Tile>
  <Tile to="/reference/api" icon="reference" hue="slate" title="Reference" chips={['HTTP API', 'CLI', 'FAQ']}>
    Every route, command and question that comes up.
  </Tile>
</Tiles>

**ProbeGlass** is a single-container monitoring daemon: it probes your
services on a schedule, keeps their history, draws the graphs, and tells you
when something breaks. It is built to stay out of the way — one binary, one
SQLite file, a few megabytes of RAM — while still answering the questions you
actually ask during an outage: *what is down, since when, and how often has it
happened?*

<img
  src={require('@site/static/img/dashboard.png').default}
  alt="The ProbeGlass dashboard: a sentence at the top saying two sensors are down, the uptime, latency and probe figures beside it, every sensor as a lamp in a rack by site, and the sensor cards in groups below."
  width="1600"
/>

*The dashboard after a week of data. The sentence at the top says what is wrong;
every lamp in the rack is one sensor, and a failing sensor sorts to the top of its
group.*

### Eight themes {#themes}

<Themes items={[
  {name: 'Light', src: require('@site/static/img/theme-light.png').default},
  {name: 'Midnight', src: require('@site/static/img/theme-dark.png').default},
  {name: 'Black', src: require('@site/static/img/theme-black.png').default},
  {name: 'Forest', src: require('@site/static/img/theme-forest.png').default},
]} />

Mist, Graphite and Plum complete the set, or Auto follows your system. See
[Dashboard settings](/configuration/dashboard.md).

```bash
docker run -d --name probeglass --restart unless-stopped \
  -p 8080:8080 -v probeglass-data:/data --cap-add NET_RAW \
  ghcr.io/j000k3r/probeglass:@TAG@
```

Open [http://localhost:8080](http://localhost:8080), create the administrator
account, then choose whether you want the simple or the advanced interface. The
dashboard starts empty, with a button for your first sensor and a link to the
[live demo](https://probeglass.dev/demo/), which shows one
sensor of every type with a week of history behind it. Once your first sensor is in,
a guided tour offers to walk you through it.

<img
  src={require('@site/static/img/tour.png').default}
  alt="The guided tour on the dashboard: a card reading 4 / 18, Status and name, explaining that the coloured dot is the state from the last probe, with a highlight ring around one sensor card's name."
  width="1600"
/>

*The tour names the parts of a sensor card, one at a time.*

:::tip Try it before you install it
There is a [clickable demo](https://probeglass.dev/demo/)
of the whole dashboard running in your browser on invented data — no container,
no account, nothing stored. It is not a copy of the interface: it is the same
files this container serves, answering from a set of recorded replies, which is
why the map, the widgets and the guided tour are all there.
:::

:::warning A hobby project, vibe coded, and nobody is liable for anything
ProbeGlass is written by one person in their spare time, who is not a professional
software developer — built for their own homelab and shared on the chance that somebody
else is looking for something similar — in dialogue with an AI coding agent. It is MIT
licensed and comes "as is", without warranty of any kind — including for the case it
exists to catch, a service that was down while the dashboard said it was fine. Do not
make it your only line of defence. **[How it came about, and how it is written today
→](/about.md)**
:::

## ⚖️ Why another monitor? {#why-another-monitor}

There are other monitoring tools, and this is not an argument against any of
them. There is also no shortage of them. It is simply that most of them are a lot
bigger than a homelab needs, in memory and in moving parts. ProbeGlass makes
the opposite bet:

| | ProbeGlass | Typical container-based monitor |
|---|---|---|
| Memory at idle | ~3 MB | 200–400 MB |
| Runtime dependencies | none (static binary) | Node.js, a JVM, or a full stack |
| Frontend build | none — plain ES modules, embedded in the binary | npm, a bundler, a CDN |
| Dependencies | pure Go, including SQLite (no CGO) | native modules |
| Data | one SQLite file you can copy | a database server, or a volume full of JSON |

The whole program is a Go binary with the dashboard baked in via `embed.FS`.
There is no build step between editing a `.js` file and reloading the page, and
building the image needs nothing but the Go toolchain.

## 🧭 What it does {#what-it-does}

- **[Sensors](/concepts/sensors.md)** — HTTP(S), TCP (with optional TLS and
  send/expect), TLS certificate expiry, ICMP ping, DNS, Docker containers and their
  image updates, single-OID SNMP, a UPS over NUT, Duplicati backups, syslog and more:
  seventeen types, with device and application templates. Configured in the web UI or
  declared in YAML.
- **[Dashboard](/getting-started/first-sensor.md)** — live status as cards, a dense
  list, a foldable **tree** by site and group, a **wall** of tiles with the recent
  checks on each one, or on a **map** of your sites. Per-sensor response-time
  charts, uptime bars, an incident timeline. Updates over Server-Sent Events, so
  there is no polling and no page reload.
- **[Sites](/configuration/dashboard.md#sites)** — the places your sensors are: the
  rack in the cellar, the VPS at a hoster. They group the dashboard and, with
  coordinates, they are drawn on the map. Optional throughout: a sensor without a
  site works exactly as it always did.
- **[History](/concepts/history.md)** — raw samples for 7 days, hourly rollups for
  90 days, daily rollups forever. Uptime percentages stay correct at every zoom
  level.
- **[Incidents](/concepts/incidents.md)** — a sensor that starts failing opens an
  incident, a recovery closes it. You see what is broken *now* and what broke
  last Tuesday.
- **[Alerts](/concepts/alerts.md)** — e-mail, Home Assistant, Telegram, Discord, Matrix,
  ntfy, Gotify, Slack, and generic webhooks with an HMAC signature. Per-sensor channel selection, per-sensor
  reminder intervals, custom message templates.
- **[Auth](/concepts/security.md)** — first-run setup with a username and a password,
  bcrypt hashing, session cookies, **accounts with three roles**, an optional
  **second factor** with one-time recovery codes, and an API key for scripts, and
  read-only keys for Home Assistant or a wall display.
- **[Home Assistant](/operations/home-assistant.md)** — the integration, listed in
  HACS, shows every sensor as an entity.
- **Config as code** — sensors, sites and channels can be declared in a YAML file,
  so a rebuild from zero takes seconds.

## 🚀 Where to go next {#where-to-go-next}

- New here? Start with **[Installation](/getting-started/install.md)**.
- Want to see it with data in it before deciding? **[Demo data](/getting-started/demo-data.md)**
  fills a database with a synthetic week in one command.
- Running it already and something looks wrong? **[Troubleshooting](/operations/troubleshooting.md)**.
- Writing a script against it? **[HTTP API](/reference/api.md)**.

## 📌 Project status {#project-status}

Version @VERSION@ — the foundation is in place and works; the feature set is still
growing. The dashboard ships in English and German. The UI is built on a message
catalogue, so an additional language is a dictionary file and one picker entry, and
translated documentation is a locale directory in this repository.

ProbeGlass is MIT licensed. Source:
[https://github.com/j000k3r/probeglass](https://github.com/j000k3r/probeglass).
