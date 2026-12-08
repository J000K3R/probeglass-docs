---
title: Scanning a network
sidebar_label: Network scan
description: Look at a private IPv4 range, see which hosts answer, and turn the result into sensors.
---

# Scanning a network

The sensor catalogue has a **Scan network** button for the first setup: give it a
private range and it looks for the hosts and services ProbeGlass already knows how
to watch, then offers them as sensors.

## What it does

1. Open **New sensor** and choose the **Network scan** tab, next to Templates and
   Single sensor.
2. Enter a private IPv4 range — `192.168.1.0/24`, up to 256 addresses — and,
   optionally, SNMP credentials.
3. **Scan.** Without SNMP the scan is TCP only. With credentials it also asks each
   answering device for its `sysDescr`, which is what lets it name a QNAP,
   Synology, UniFi, MikroTik, Proxmox or TrueNAS and suggest that template's checks.
4. The usual checks start ticked: ping, the web interfaces, a recognised
   application's own checks, SSH, the certificate on 443 and the SNMP checks. The
   others (SMTP, DNS, SMB, printing, MQTT, a certificate on another port) are
   offered unticked. Choose the group for the new sensors and **Add selected
   sensors**.

The scan dials a fixed list of ports — the ones the templates in this program
already use (SSH, HTTP/HTTPS, SMB, MQTT, the web interfaces of common homelab apps,
and so on). It is not a general-purpose port scanner and there is no field for an
arbitrary port list.

## What it suggests

Each host is shown with the name reverse DNS gives it, its open ports (HTTPS ones
marked) and the applications it was recognised as.

- **Ping** for every host that answered.
- **A recognised application's own checks** when its port answered: Jellyfin's
  health text, Home Assistant, Immich, Uptime Kuma, Plex, InfluxDB, Mosquitto
  and the others the catalogue knows. A check that needs an API key (the *arr
  apps) is left to the catalogue, where the key can be entered.
- **A web check** for every other web port. Each port is asked for a TLS
  handshake, so Proxmox on 8006 or DSM on 5001 gets an `https://` check rather
  than one that can only fail, and a **certificate** check for 443 (or the one
  HTTPS port a host has).
- **SSH, SMTP, DNS, SMB, IPP and MQTT** as service checks when those ports are
  open.
- **Uptime** over SNMP, plus the SNMP checks of the matching template when the
  device identified itself (a QNAP's temperatures, for example).
- The sensors are named after what they watch — "Jellyfin · Health", "nas ·
  SSH server" — rather than after an address.

## Limits

- **Private networks only.** RFC1918, loopback and link-local IPv4 ranges are
  accepted; a public range is refused before anything is dialled.
- **At most 256 addresses.** Use `/24` or smaller.
- **Administrators only.** A scan dials addresses the caller chose and creates
  sensors, so it belongs with the other configuration actions.
- **Credentials are not stored.** The SNMP values are used for the scan; the
  sensors that are created carry the ones their checks need, masked in the API like
  every other credential.

A `/24` with all ports closed can take half a minute. The scan has a 90-second
budget and reports a timeout rather than running forever.
