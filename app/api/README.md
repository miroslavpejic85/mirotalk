![restAPI](restAPI.png)

## Create a Meeting

To initiate a meeting, send an HTTP request to MiroTalk’s server with your API key. Set your own `API_KEY_SECRET` in `.env`, every request is refused while it is empty or still the old published default:

```bash
API_KEY_SECRET=your_api_key_secret # generate it with: openssl rand -hex 32
```

Then use the same value in the examples below.

Use the following examples to make API calls:

```bash
# Node.js
node meeting.js
node join.js
node token.js

# PHP
php meeting.php
php join.php
php token.php

# Python
python3 meeting.py
python3 join.py
python3 token.py # rename token in something else

# Bash
./meeting.sh
./join.sh
./token.sh
```

The server response will contain a meeting URL that can be embedded in your client using an iframe.

The `meeting` folder also has `getMeeting`, `endMeeting`, `removePeer` and `peerAction` (mute, stop camera or screen share). See [all endpoints](https://docs.mirotalk.com/mirotalk-p2p/api/) for the settings they need.

---

## Choose what participants can use

Add `permissions` to the token of `/api/v1/join` or `/api/v1/token` to choose what the participants, everyone who is not a presenter, can use in the room. They are signed in the token, so nobody can change them in the link.

```js
token: {
    username: 'username',
    password: 'password',
    presenter: true,
    expire: '1h',
    permissions: 'webinar', // or { chat: false, screen: false }, or { preset: 'webinar', chat: false }
}
```

- **Presets**: `open`, `webinar`, `private`, the same as in **Settings → Moderation**.
- **Permissions** (`true` or `false`): `microphone`, `camera`, `screen`, `chat`, `files`, `media`, `polls`, `whiteboard`, `editor`, `snapshot`, `reactions`, `raiseHand`, `transcription`, `chatSave`, `editorSave`, `whiteboardSave`, `recording`.
- The first token with `permissions` that joins sets the rules of the room: add them to every link, or participants who arrive before are not limited. Presenters can change them later.
- `POLICY_*` in the `.env` always wins, and an unknown name returns `400`.

---

## Embed a Meeting

To embed a meeting in your service or app, use an iframe with the source attribute set to the meeting URL obtained from the HTTP response.

```html
<iframe
    allow="camera; microphone; speaker-selection; display-capture; fullscreen; clipboard-read; clipboard-write; web-share; autoplay; picture-in-picture"
    src="https://p2p.mirotalk.com/join/test"
    style="height: 100vh; width: 100vw; border: 0px;"
></iframe>
```

---

## Fast Integration

Integrate video meetings into your website or application quickly by incorporating the following iframe code:

```html
<iframe
    allow="camera; microphone; speaker-selection; display-capture; fullscreen; clipboard-read; clipboard-write; web-share; autoplay; picture-in-picture"
    src="https://p2p.mirotalk.com/newcall"
    style="height: 100vh; width: 100vw; border: 0px;"
></iframe>
```
