---
title: Alerts
sidebar_label: Alerts
description: Alert channels, when they fire, message templates, and webhook signing.
---

# Alerts

An alert channel is somewhere a notification can go. A sensor is attached to zero
or more channels, and ProbeGlass speaks to them in parallel: one unreachable
channel never delays the others, and never suppresses them.

<img
  src={require('@site/static/img/alerts.png').default}
  alt="The Alerts tab: one card per channel, each with the channel type, the sensors attached to it and the buttons to test, edit or delete it."
  width="1600"
/>

## Supported channels {#supported-channels}

| Channel | Required fields | Optional fields |
|---|---|---|
| E-mail | `host`, `from`, `to` | `from_name`, `port`, `security`, `username`, `password` |
| Home Assistant | `server_url`, `token`, `service` | `open_dashboard` |
| Telegram | `bot_token`, `chat_id` | `thread_id`, `silent` |
| Discord | `webhook_url` | `username` |
| Matrix | `homeserver_url`, `access_token`, `room_id` | — |
| ntfy | `topic` | `server_url`, `token`, `priority` |
| Gotify | `server_url`, `token` | `priority` |
| Slack | `webhook_url` | `channel` |
| Webhook | `url` | `method`, `hmac_secret` |

Set them up under **Alerts**. The form is generated from the server's own
description of each channel type (`GET /api/channel-types`), so the field list
you see is the field list the sender actually reads — a field cannot be
documented in the UI and ignored in the code, or the other way round.

Every channel has a **Test** button that sends a real message through the real
sender. It is the only reliable way to find out that a chat ID is wrong or that a
homeserver blocks your token, and it takes five seconds.

Secrets — bot tokens, webhook URLs, access tokens, HMAC keys — are never
returned by the API. The UI receives a marker instead, and sending that marker
back preserves the stored value rather than overwriting it with the literal
text. A channel can therefore be edited without retyping its credentials.

## Getting the credentials {#getting-the-credentials}

Every one of these needs something that is issued by somebody else — a bot token,
a webhook URL, a chat ID — and none of it is guessable. The dialog shows the
recipe for the type you picked, under the fields, in full. It is repeated here
because this page is what you have open when you are hunting for the token.

<img
  src={require('@site/static/img/channel-telegram.png').default}
  alt="The New channel dialog on Telegram: the bot token with the Connect to Telegram button beneath it, the other fields, and a numbered list headed Setting up Telegram that says what to do in which order."
  width="1600"
/>

### E-mail

1. Enter the SMTP server and its port: 587 with **STARTTLS** is the usual one,
   465 with **TLS** the other. **None** is for a relay on your own network and
   sends everything, a password included, in the clear — ProbeGlass refuses to
   send a password unencrypted unless you chose it on purpose.
2. Fill in user and password if the server wants a login. Gmail, Outlook and most
   other providers want an **app password** here, made in the account's security
   settings, not the password you sign in with.
3. Enter the sender address and one or more recipients, separated by commas. **Sender
   name** is what the inbox shows instead of the address; left empty, it is ProbeGlass.
4. Press **Test**. A temporary refusal (4xx) is retried like any other delivery; a
   permanent one (5xx) is not, and the server's answer is shown.

### Home Assistant

1. In Home Assistant, open your profile, then **Security → Long-lived access
   tokens**, and make a token. Paste it here.
2. Enter Home Assistant's address, such as `http://homeassistant.local:8123`.
3. Enter the notify service to call: `notify.mobile_app_phone` for one phone, or
   a notify group such as `notify.family` for several. The `notify.` is optional.
4. With **Tap opens dashboard**, a tap on the notification opens the sensor in
   ProbeGlass. That needs `PROBEGLASS_BASE_URL` set to the address your phone
   reaches ProbeGlass at.

This is the other direction from the [Home Assistant
integration](/operations/home-assistant.md), which shows
ProbeGlass's sensors as entities in Home Assistant.

### Telegram

1. Open [@BotFather](https://t.me/BotFather) in Telegram and send it `/newbot`. It
   asks for a name and answers with a token.
2. Paste that token into **Bot token** and press **Connect to Telegram**.
3. Open your bot with **Open bot**, or scan the QR code with your phone, and tap
   **Start**. For a group, press **Add to a group** and pick the group.
4. Your chat appears below the token, marked as just connected by you. Press
   **Use this chat**: ProbeGlass fills in the chat ID and sends a test message.
5. When the message has arrived, press **Save**.

Anybody who finds a bot can write to it. That is why nothing is taken over until
you confirm it, and why the chat you opened with the link is marked. The list
holds the chats of the last 24 hours, which is as long as Telegram keeps them.

**A bot that another program uses as well** cannot be connected this way if that
program collects the bot's messages, because Telegram hands them to one reader
only. Make a bot of its own for ProbeGlass, or type the chat ID into **Chat ID**
yourself. A group's ID starts with a minus, like `-1001234567890`; a person's does
not. Sending works either way.

**The token belongs in no chat, no issue and no ticket**: anyone who has it
controls the bot. ProbeGlass strips it out of error messages for the same reason.

`thread_id` is for groups with topics only, and is the topic's own ID, not the
group's. It is filled in when somebody wrote in that topic and you pick it from the
list.
`silent` delivers without a notification sound.

### Discord

1. In Discord, open the settings of the channel that should carry the alerts.
2. Go to **Integrations → Webhooks** and press **New Webhook**.
3. Give it a name, pick the channel, and press **Copy Webhook URL**.
4. Paste it into **Webhook URL**. Anyone who has it can post to that channel,
   which is why it is stored as a secret.

`username` overrides the name the webhook posts under, in place of the one
configured in Discord.

### Matrix

1. Enter the base address of your homeserver, **without** the `/_matrix` path:
   `https://matrix.example.org`, not `https://matrix.example.org/_matrix/client`.
2. In Element, open **Settings → Help & About**, expand **Advanced**, and reveal
   the access token. Paste it into **Access token**.
3. Open the room's settings, go to **Advanced**, and read the **Internal room
   ID**. It starts with `!` and carries a colon, like `!kRcQvYtLmNpZxW:matrix.org`.
4. The account the token belongs to has to be in that room already — a room it
   has not joined cannot be posted to.

The access token is the whole account, not just this channel. Treat it like a
password, and use a dedicated account if you can.

### ntfy

1. Pick a topic name and subscribe to it in the ntfy app, or open your server's
   page with that topic in the address, so that you can see what arrives.
2. Enter it in **Topic**. Leave **Server URL** as it is to use the public
   `https://ntfy.sh`.
3. On the public server, **anyone who guesses the topic can read your alerts** —
   a phone that went down at 3 a.m., a sensor called `Garage`. Choose a long,
   unguessable name, or run your own server and enter its address there.
4. Fill in an access token only if that server asks for one. `priority` takes
   `min`, `low`, `default`, `high` or `urgent`.

### Gotify

1. Open your Gotify server in a browser and sign in — it is the other self-hosted
   push server a homelab tends to have, and it needs no account outside the LAN.
2. Under **Apps**, press **Create Application**, give it a name, and copy the token
   it shows. That token is the whole credential: it can post to its own
   application and read nothing back, which is why it is safer to keep than an
   account password.
3. Paste it into **App token**, and enter the server's base address in **Server
   URL** — `https://gotify.example.org`, without `/message` at the end.
4. Subscribe to that application in the Gotify phone app. `priority` is Gotify's
   own 0-to-10 scale; leave it empty and a down alert goes out at 8, a reminder at
   6 and a recovery at 4.

### Slack

1. Open [api.slack.com/apps](https://api.slack.com/apps), press **Create New App
   → From scratch**, and pick the workspace.
2. In the app's settings, open **Incoming Webhooks** and switch **Activate
   Incoming Webhooks** on.
3. Press **Add New Webhook to Workspace**, pick the channel the alerts should go
   to, and allow it.
4. Copy the webhook URL Slack shows and paste it here.

The receiving channel is baked into that URL. Fill in **Channel override** only to
send somewhere else; the `#` is added for you.

### Generic webhook

1. Enter the address on your own side that should receive the alerts, and make it
   accept a `POST`.
2. Each request carries `Content-Type: application/json` and the header
   `X-ProbeGlass-Event` with the kind of event in it. The body is described
   under [Generic webhooks](#generic-webhooks).
3. With an **HMAC secret** set, the body is signed with HMAC-SHA256 and the
   signature arrives in `X-ProbeGlass-Signature`, prefixed with `sha256=`.
   Compare it before you act on the body. The field has a **Generate** button:
   it makes 128 random bits as hex, shows the value and copies it, so the same
   secret can go into your receiver's environment or configuration.
4. Press **Test** before you rely on it: the test event goes through the same
   sender, the same signing and the same retries as a real outage.

## When alerts fire {#when-alerts-fire}

| Event | When |
|---|---|
| `down` | A sensor has failed `retries` times in a row and an incident opens |
| `reminder` | A sensor has been down for `reminder_every` seconds since the last alert |
| `escalation` | An incident is still open and unacknowledged after the sensor's `escalate_after`; sent once, to the second channel list |
| `up` | A sensor that was down succeeded again, naming how long it was down |
| `test` | You pressed the Test button |

Nothing is sent for the individual failed probes below the retry threshold, for
**Run now** probes, or for a sensor that was already down when ProbeGlass
started — a container restart neither loses an outage nor re-announces one.

## Weekly report {#weekly-report}

At the bottom of **Alert channels**, a summary of the last seven days can go out
once a week, on the day and at the hour you choose, through the channels you tick:

- how available everything was, and how many outages there were and how long;
- what is down right now;
- the sensors with the most trouble, and the slowest ones;
- how the Duplicati backup jobs stand;
- a link to the dashboard, when `PROBEGLASS_BASE_URL` is set.

**Preview** shows the report as it would go out, **Send now** sends it at once.
A ProbeGlass that was off at the hour sends the missed report shortly after it
starts. The panel shows when the last one went out and, if it failed, why.

## Escalation {#escalation}

A sensor can carry a second list of channels and a delay. The ordinary
`channels` hear about the outage first; if it is still open and nobody has
acknowledged it after `escalate_after`, the `escalate_channels` are told once.
Acknowledgement stops it. The incident records that the message went out, so a
restart cannot send it a second time, and a failed send is not retried beyond
the dispatcher's own three attempts.

Both are set in the sensor form, under **Escalation**, and in a configuration
file as `escalate_after` and `escalate_channels`.

## Message templates {#message-templates}

Messages are written in the language of the dashboard: the one the first
administrator chose. **Language of the messages** in the channel's form sets another
one for that channel. A generic webhook stays English unless you change it there,
because a program may be matching on the words.

Every message can also say what you want it to. Open **Alerts** and edit a channel: the
form shows what an outage looks like there, as a chat message or as a notification on
a phone. Press **Open the editor** and write right in the example. There is one text for
each of down, recovered, reminder, escalation, the test message and the weekly report,
and one for all other alerts.

These variables are replaced when the message is sent:

| Variable | |
|---|---|
| `%NAME%` | Name of the sensor |
| `%TYPE%` | Its type, such as `http` or `ping` |
| `%TARGET%` | Its address or target |
| `%GROUP%` | Its group |
| `%TAGS%` | Its tags, separated by commas |
| `%STATUS%` | The status in words, in the message's language |
| `%MESSAGE%` | What the last check answered, such as `HTTP 503 Service Unavailable` |
| `%LATENCY%` | Response time, only when the check succeeded |
| `%STATUS_CODE%` | HTTP status code, if there is one |
| `%DOWN_FOR%` | How long the outage has lasted |
| `%DOWN_SINCE%` | When the outage began |
| `%FACTS%` | The details as a table, or as lines outside an e-mail |
| `%TIME%` | When this message was written |
| `%URL%` | A link to the sensor, built from `base_url` |

The weekly report is about all sensors and has its own:

| Variable | |
|---|---|
| `%REPORT%` | The report itself. Without it, only your text is sent |
| `%PERIOD%` | The seven days it covers |
| `%UPTIME%` | Availability in percent |
| `%SENSORS%` `%OUTAGES%` | Number of sensors and of outages |
| `%DOWNTIME%` | Length of all outages together |
| `%HEADLINE%` `%SUMMARY%` | The headline of the report and its summary in one sentence |
| `%TIME%` `%URL%` | When it was written, and a link to the dashboard |

A line whose variables are all empty is left out, so `Group: %GROUP%` disappears for
a sensor without a group.

### The message editor {#message-editor}

<img
  src={require('@site/static/img/message-editor.png').default}
  alt="The message editor: buttons for formatting at the top, below them a Telegram message that is being written, with blue blocks for its variables, and beside it the list that explains each variable."
  width="1600"
/>

Click into the title or the text and write. Variables are the blue blocks. **Insert
variable** lists them with what each one means, and typing `%NAME%` makes a block too.
Emptying a text, or **Back to the built-in text**, brings the built-in one back.
**Preview** shows the message without the blocks, **Apply** hands the texts to the
channel, and **Save** there keeps them.

### Ready-made texts {#ready-made-texts}

You do not have to start from nothing. **Templates** in the editor holds five wordings of
every message, each shown with the message you are writing:

| Template | |
|---|---|
| Short | Only what matters |
| Detailed | With every detail |
| Friendly | In whole sentences |
| Loud | Cannot be missed |
| Technical | Like a log |

Choose one, then change it as you like. It is used for the message chosen at the top and
for no other: an outage can be loud, the recovery short and the weekly report friendly.
The list of messages names the template each of them has. The texts come in the language
of the channel's messages. **Undo** and **Cancel** work as always, and **Back to the built-in
text** returns to what ProbeGlass says by itself.

### What each service can show {#message-formatting}

| Service | In the text |
|---|---|
| Telegram, Discord, Matrix | bold, italic, underlined, struck through, fixed width, links |
| Slack | the same without underlined |
| ntfy, Gotify, Home Assistant, webhook | words only |

Texts you wrote before there was an editor are sent as they were until you apply
something in it. From then on they are kept in the notation below.

### The mail editor {#mail-editor}

For an e-mail channel the same editor can do more. The mail itself is the editor. Click into the subject, the headline, the
text, the button or the line at the bottom, and write.

<img
  src={require('@site/static/img/mail-editor.png').default}
  alt="The mail editor: a ribbon with formatting at the top, below it the mail with blue blocks for its variables, and beside it the list that explains each variable."
  width="1600"
/>

- **Message.** Choose at the top which message you are writing: outage, recovery,
  reminder, escalation, test message, weekly report, or the text for all other alerts.
  **Back to the built-in text** undoes everything you wrote for it.
- **Start.** Undo, kinds of paragraph, size, bold, italic, underlined, struck through,
  text colour, highlight, alignment, lists and links. Ctrl+B, Ctrl+I, Ctrl+U, Ctrl+K and
  Ctrl+Z work as well (Cmd on a Mac).
- **Insert.** Variables, pictures, links, emojis, a line and the table of details. A
  picture can also be pasted or dropped into the text. It is made smaller if needed and
  travels inside the mail, so the mail app does not have to load it. Click a picture to
  change its width.
- **Text templates.** The five [ready-made texts](#ready-made-texts), also for mails.
- **Design templates.** Signal, Paper, Poster, Compact, Night and Console, each with a small
  preview in the language of your dashboard.
- **Look.** Your own logo or none, the font, always light or always dark, and the
  colours for an outage, a recovery and the button.

Variables are the blue blocks. **Insert variable** lists them with what each one means,
and **Keep the list beside the mail** leaves that list open. Typing `%NAME%` makes a
block too. Click a block to read what it stands for.

The name beside the logo, the button and the line at the bottom are shared by all mails
of the channel. Empty one and it disappears; **Look** brings it back.

**Preview** shows the mail exactly as it is sent, and you can look at it on a phone's
width, in light and in dark. **Apply** hands the result to the channel; **Save** there
keeps it. Use **Test** to send yourself one, because mail apps differ in small ways.

### In the configuration file {#message-texts-in-the-file}

The texts are `title_template_<event>` and
`body_template_<event>`, with `down`, `up`, `reminder`, `escalation`, `test` or
`report`. Without the event they apply to every alert that has no text of its own:

```yaml
channels:
  - name: Homelab Telegram
    type: telegram
    config:
      bot_token: "123456:ABC-DEF..."
      chat_id: "-1001234567890"
      language: de
      title_template_down: "%NAME% is down"
      body_template_down: |
        %MESSAGE%
        Group: %GROUP%
        %URL%
```

Add `text_format: rich` to use formatting in a `body_template` of any channel but
e-mail, which has it anyway: `**bold**`, `*italic*`, `[words](https://…)` and
`[words]{underline strike code}`. Without it a text is sent as it is typed.

For conditions, a text may also be a Go
[`text/template`](https://pkg.go.dev/text/template) with `.Name`, `.Type`,
`.Target`, `.Group`, `.Status`, `.Message`, `.LatencyMS`, `.StatusCode`,
`.DownFor`, `.DownSince`, `.Time` and `.URL`.

A text that fails to parse, or that comes out empty, falls back to the built-in
wording for that event rather than losing the alert.

## Generic webhooks {#generic-webhooks}

A webhook channel sends JSON. The payload shape is part of the public API, so
additions to it stay backwards compatible:

```json
{
  "event": "down",
  "title": "Nextcloud is down",
  "message": "HTTP 503 Service Unavailable",
  "url": "https://probeglass.lan/#/dashboard",
  "timestamp": "2026-10-08T12:00:00Z",
  "sensor": {
    "id": 3,
    "name": "Nextcloud",
    "type": "http",
    "target": "https://cloud.example.org/status.php",
    "group": "Services",
    "tags": ["web"]
  },
  "result": {
    "ts": "2026-10-08T12:00:00Z",
    "success": false,
    "status_code": 503,
    "message": "HTTP 503 Service Unavailable",
    "latency_ms": 42.1
  },
  "incident": {
    "id": 17,
    "started_at": "2026-10-08T12:00:00Z",
    "cause": "HTTP 503 Service Unavailable"
  }
}
```

`title` and `message` are the rendered templates — the same text the chat
channels show. `incident` is present for `down`, `reminder`, and recovery
events, and carries `resolved_at` once the outage is over.

Two headers travel with it:

- `X-ProbeGlass-Event` — `down`, `up`, `reminder`, or `test`
- `X-ProbeGlass-Signature` — `sha256=<hex>`, present only when `hmac_secret`
  is set

The signature is HMAC-SHA256 over the **exact request body bytes**, so verify it
against the raw body before parsing:

```python
import hmac, hashlib, os
from flask import Flask, request, abort

app = Flask(__name__)
SECRET = os.environ["PROBEGLASS_HMAC"].encode()

@app.post("/hooks/probeglass")
def hook():
    expected = "sha256=" + hmac.new(SECRET, request.get_data(), hashlib.sha256).hexdigest()
    if not hmac.compare_digest(expected, request.headers.get("X-ProbeGlass-Signature", "")):
        abort(401)
    event = request.headers["X-ProbeGlass-Event"]
    ...
```

`method` defaults to `POST`, and must be `POST`, `PUT`, or `PATCH`. It changes the
verb but not the body.

## Delivery and retries {#delivery-and-retries}

Delivery runs off the scheduler goroutine: a slow chat webhook must never delay
the next probe. Each channel gets up to three attempts with a linear backoff,
and:

- `429` and `5xx` are retried — the service is busy or broken, and might not be
  in a moment.
- Other `4xx` responses are not — a bad token will not fix itself, and retrying
  it just makes the log noisier.

A channel that keeps failing has its error recorded and surfaced in the UI. It
does not block its siblings: the fan-out is one goroutine per channel.

## A note on secrets in logs {#a-note-on-secrets-in-logs}

The Telegram sender strips the bot token out of error messages before they reach
a log line or the UI. That matters more than it sounds: the Telegram API puts the
token in the URL of every request, so a naive `%v` on a failed request would print
it — and log lines end up in bug reports and pasted into chat.

See [Security](/concepts/security.md) for the rest of the model.
