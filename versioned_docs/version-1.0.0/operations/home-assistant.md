---
title: Home Assistant
sidebar_label: Home Assistant
description: The ProbeGlass integration for Home Assistant, listed in HACS — every sensor as an entity, on a read-only key.
---

# Home Assistant

The [ProbeGlass integration](https://github.com/J000K3R/probeglass-homeassistant) brings every sensor into Home Assistant:
whether it is reachable, its status, its latency and its uptime. Build
automations on them, put them on a dashboard, or have Home Assistant tell you
when the NAS goes quiet. It is listed in the HACS default catalog.

The integration only reads. It signs in with a [read-only
key](/concepts/security.md), so nothing in Home Assistant can change a sensor, a
channel or a setting.

## Installing

1. In Home Assistant, open **HACS** (the **Marketplace** since 2026.11), search
   for **ProbeGlass** and install it. Restart Home Assistant if it asks you to.
2. In ProbeGlass, open **Settings → Access → Read-only keys** and create a key
   named after Home Assistant. Copy it; it is shown once and starts with `pgr_`.
3. In Home Assistant, go to **Settings → Devices & services → Add integration**,
   pick **ProbeGlass**, and enter the address (for example
   `http://192.168.1.10:8080`) and the key.

It needs ProbeGlass 0.5.0 or later, and Home Assistant 2026.11 or later (2026.3
or later with HACS installed separately).

## What you get

One device for the installation, with a **Problem** sensor that is on while
anything is down, the counts from the dashboard header and the overall uptime.
And one device per ProbeGlass sensor with **Reachable**, **Status**,
**Latency**, **Uptime** and **Status since**. New sensors appear by themselves.

The full list of entities, an example automation and the source are in the
[integration's repository](https://github.com/J000K3R/probeglass-homeassistant).

## The other direction

The integration shows ProbeGlass in Home Assistant. To have ProbeGlass send its
alerts *through* Home Assistant, to the companion app for example, use the
[Home Assistant channel](/concepts/alerts.md#home-assistant).
