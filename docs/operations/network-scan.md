---
title: Scanning a network
sidebar_label: Network scan
description: Look at your home network, see what each device is, and turn the ones worth watching into sensors.
---

# Scanning a network

The sensor catalogue has a **Network scan** for the first setup. It looks at your
home network, tells you what each device is — router, NAS, server, printer, phone —
and suggests the checks that make sense for it.

## Step 1: choose the network

1. Open **New sensor** and choose **Network scan**, the third of the three ways
   in beside Templates and Single sensor.
2. The network is filled in already. ProbeGlass takes it from its own network
   card, from the host's routing table when it is mounted (see
   [MAC addresses and makers](#mac-addresses-and-makers)), from the address you
   opened the dashboard on, or from the DNS server
   Docker passed down from the host, which is usually your router. It never
   offers a Docker network. A chip under the field names each network it found
   and where from; type another one if it guessed wrong. Up to 256 addresses
   (`/24`) can be scanned.
3. **Look closely at servers** is on by default: on a host with SSH or several
   services the scan tries about 250 more ports where self-hosted applications
   usually live.
4. **SNMP credentials** are optional. With them a device that answers SNMP also
   says what it is (`sysDescr`), which names a QNAP, Synology, UniFi, MikroTik,
   Proxmox or TrueNAS and brings that template's SNMP checks.
5. **Scan.** A `/24` usually takes 10 to 40 seconds. A bar shows how many
   addresses are checked, how many devices answered and about how long is left.

## Step 2: choose what to watch

The second dialog lists every device that answered — to a port, to ping, or by
being in the neighbour table — in two lists:

- **Worth watching**: routers, network gear, NAS boxes, servers, printers,
  smart-home devices with a service of their own. Their usual checks start ticked.
- **Other devices**, folded away: phones, computers, speakers, TVs and devices
  with nothing to check. They come and go by design, so a sensor on one would
  only report that somebody went home. Their checks are offered unticked, with a
  sentence that says why.

Each device shows what the scan could find out about it:

| Shown | Where it comes from |
| --- | --- |
| Name | mDNS (`Nicos-iPhone`), NetBIOS (Windows, Samba) or reverse DNS |
| Kind, system and model | the title of its web page (`FRITZ!Box`, `Synology DiskStation`, `Proxmox`), its SSH greeting (`Debian`, `Ubuntu`, Dropbear on access points), SNMP, its name, and the TTL of its ping reply (64 Linux/Apple, 128 Windows, 255 network gear) as a last hint |
| MAC address and maker | the host's neighbour table and the IEEE registry; on a Docker bridge only with the `/host/net` mount or `network_mode: host`, see below. A *private* address is one a phone made up. |
| Symbol | the logo of its system or maker: one ProbeGlass ships (UniFi, Synology, Proxmox, MOS, Pi-hole, …), else one from the online catalogue the icon picker uses, [Dashboard Icons](https://dashboardicons.com) (FRITZ!Box, Apple, Sonos, Raspberry Pi, HP, …); without either, a drawing of its kind. The sensors created for it carry the same symbol; a catalogue logo is imported once, when the first sensor needs it, and then appears among the uploaded images in the icon picker |
| Services | the open ports in words (`SSH`, `HTTPS`, `Vaultwarden (8080)`); a server with many ports gets a table of port, protocol and application |

At the top you can **search** across all of that (name, IP, maker, system,
application) and **filter**: switch device types off (no phones, no media) or
kinds of check (no certificates, no ping). What a filter hides is not created.
The tick beside each device's name selects or clears all of its checks;
**Restore recommendation** and **Untick all** work on what the filters show.
Choose the group for the new sensors and **Add selected sensors**.

## What it suggests

- **Ping** for every device worth watching.
- **A recognised application's own checks** when its port answered: Jellyfin's
  health text, Home Assistant, Immich, Uptime Kuma, Plex, InfluxDB, Mosquitto and
  the others the catalogue knows. A check that needs an API key (the *arr apps) is
  left to the catalogue, where the key can be entered.
- **A web check per application.** Every web port is opened and named after its
  page's title, so the check reads "Vaultwarden (port 8080)". Error pages and web
  server placeholders do not count as applications. Each port is asked for a TLS
  handshake, so Proxmox on 8006 or DSM on 5001 gets an `https://` check. One
  application on 80 and 443 gets one ticked check (the HTTPS one); an appliance
  such as a router or printer gets one web check ticked rather than one per port;
  on a server, ports whose page did not name itself are offered unticked.
- **A certificate check** for 443, or the one HTTPS port a host has.
- **SSH, SMTP, DNS, SMB, IPP and MQTT** as service checks when those ports are
  open; only SSH starts ticked.
- **Uptime** over SNMP, plus the SNMP checks of the matching template.
- Sensors are named after what they watch — "Vaultwarden (mos)", "Jellyfin ·
  Health", "nas · SSH server" — and get a port or a number when a name is taken.

## MAC addresses and makers

A container on a Docker bridge sees the LAN through network address translation,
so it never learns the other devices' MAC addresses; the scan then says so in a
note and identifies devices by everything else. The host does learn them: it
forwards every probe of the scan and resolves each answering device's MAC
address. Hand the container the host's network tables, read-only, and the scan
reads them from there:

```yaml
services:
  probeglass:
    volumes:
      - probeglass-data:/data
      - /proc/1/net:/host/net:ro
```

The mount also gives the scan dialog the host's routing table, so it fills in
the right home network on a bridge too. It shows the host's network tables
(neighbours, routes, open connections) and nothing else; it gives no way to
change them.

The other way is the host's network itself:

```yaml
services:
  probeglass:
    network_mode: host   # instead of the ports: section
```

with the dashboard on the host's port 8080. Ping-only devices are found with
`cap_add: NET_RAW`, which the shipped compose file already sets.

## Limits

- **Private networks only.** RFC1918, loopback and link-local IPv4 ranges are
  accepted; a public range is refused before anything is dialled.
- **At most 256 addresses.** Use `/24` or smaller.
- **A fixed port list.** The scan dials the ports the templates use and, on
  servers, a fixed list of common application ports. It is not a general-purpose
  port scanner and there is no field for an arbitrary port list.
- **Administrators only.** A scan dials addresses the caller chose and creates
  sensors, so it belongs with the other configuration actions.
- **Credentials are not stored.** The SNMP values are used for the scan; the
  sensors that are created carry the ones their checks need, masked in the API like
  every other credential.

The scan has a 90-second budget and reports a timeout rather than running forever.
