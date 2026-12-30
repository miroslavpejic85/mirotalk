<div align="center">
    <a href="https://p2p.mirotalk.com" target="_blank">
        <img src="public/images/mirotalk-icon.png">
    </a>
</div>

<h1 align="center">MiroTalk P2P - Open Source Self-Hosted WebRTC P2P Video Conferencing</h1>

<p align="center"><strong>Open Source Peer-to-Peer Video Conferencing You Can Self-Host in Minutes</strong></p>

<p align="center"><em>Free, Secure, Fast Real-Time Communication - up to 8K, 60fps. Works in All Browsers and Platforms.</em></p>

<br />

<div align="center">

[![GitHub Stars](https://img.shields.io/github/stars/miroslavpejic85/mirotalk?style=social)](https://github.com/miroslavpejic85/mirotalk/stargazers)
[![GitHub Forks](https://img.shields.io/github/forks/miroslavpejic85/mirotalk?style=social)](https://github.com/miroslavpejic85/mirotalk/network/members)

<a href="https://choosealicense.com/licenses/agpl-3.0/">![License: AGPLv3](https://img.shields.io/badge/License-AGPLv3_Open_Source-blue.svg)</a>
<a href="https://hub.docker.com/r/mirotalk/p2p">![Docker Pulls](https://img.shields.io/docker/pulls/mirotalk/p2p)</a>
<a href="https://github.com/miroslavpejic85/mirotalk/commits/master">![Last Commit](https://img.shields.io/github/last-commit/miroslavpejic85/mirotalk)</a>
<a href="https://discord.gg/rgGYfeYW3N">![Discord](https://img.shields.io/badge/Discord-Community-5865F2?logo=discord&logoColor=white)</a>
<a href="https://www.linkedin.com/in/miroslav-pejic-976a07101/">![Author](https://img.shields.io/badge/Author-Miroslav_Pejic-brightgreen.svg)</a>

</div>

<br />

<p align="center"><strong>MiroTalk P2P</strong> is a <strong>self-hosted, open-source video conferencing</strong> platform using direct <strong>peer-to-peer WebRTC connections</strong> for fast, secure, real-time communication. Deploy on your own server in minutes. Enjoy unlimited rooms, no time limits, end-to-end privacy, and a rich feature set - all under your control.</p>

<p align="center">
    <a href="https://p2p.mirotalk.com">Try Live Demo</a> · <a href="https://p2p.mirotalk.com/privacy">Privacy</a> · <a href="https://docs.mirotalk.com/mirotalk-p2p/self-hosting/">Documentation</a> · <a href="https://discord.gg/rgGYfeYW3N">Discord</a> · <a href="https://github.com/sponsors/miroslavpejic85">Sponsor</a>
</p>

<br />

<p align="center">
    <a href="https://p2p.mirotalk.com/">
        <img src="public/images/p2p.png" alt="MiroTalk P2P - Open Source Video Conferencing">
    </a>
</p>

<p align="center">Proudly sponsored by</p>

<h1 align=center><a href="https://www.recall.ai/?utm_source=github&utm_medium=sponsorship&utm_campaign=miroslavpejic85-mirotalk">Recall.ai</a> - API for meeting recording</h1>
<p align="center">An API for recording Zoom, Google Meet, Microsoft Teams, and in-person meetings.</p>

<hr />

<br />

<details>
<summary>✨ Why MiroTalk P2P?</summary>

<br/>

|                    | MiroTalk P2P                                                                                         | Other Solutions             |
| ------------------ | ---------------------------------------------------------------------------------------------------- | --------------------------- |
| 💰 **Cost**        | Free & Open Source (AGPLv3). [One-time fee licenses](https://docs.mirotalk.com/sites/p2p/) available | Paid plans                  |
| 🏠 **Self-hosted** | ✅ Full control over your data                                                                       | ❌ Cloud only               |
| 🔒 **Privacy**     | Your server, your rules                                                                              | Third-party data processing |
| ⏱️ **Time limits** | Unlimited                                                                                            | 40-60 min on free tiers     |
| 🏢 **Rooms**       | Unlimited concurrent rooms                                                                           | Limited                     |
| 🎥 **Resolution**  | Up to 8K @ 60fps                                                                                     | Up to 1080p                 |
| 🌍 **Languages**   | 133 languages                                                                                        | ~30-80                      |
| 🔌 **API**         | Full REST API included                                                                               | Paid add-on                 |
| 🤖 **AI Features** | ChatGPT (OpenAI) integration                                                                         | Paid AI add-ons             |
| 🧩 **Rebrand**     | Full source code, white-label ready                                                                  | Limited branding options    |
| 📦 **Deploy**      | Docker, Node.js, one-click install                                                                   | N/A (SaaS only)             |

</details>

<details>
<summary>🚀 Features</summary>

<br/>

- 🎥 Video up to **8K @ 60fps** · Screen sharing · Recording · Picture-in-Picture
- 📲 Installable app (PWA) on desktop and phones: own window, dock / home screen icon, no app stores
- 🎭 [Video effects](public/video-effects/README.md) processed in the browser: face accessories, animated 2D & 3D avatars that blink and talk, beauty & colour filters, background blur or replacement, auto framing
- 💬 Chat with Markdown, emoji & optional GIF search ([KLIPY](https://partner.klipy.com/)) · New messages over the video, to keep the eyes on the camera · Collaborative whiteboard · Shared P2P editor · Live polls & quizzes · Breakout rooms · File sharing
- 🤖 ChatGPT (OpenAI) integration · Speech recognition · Voice commands
- 🔒 OIDC auth · [Host protection](https://docs.mirotalk.com/mirotalk-p2p/host-protection/) · JWT credentials · Room passwords · Lobby · Moderation rules · Peer-to-peer encryption
- 🎛️ [Guest permissions](https://docs.mirotalk.com/mirotalk-p2p/guest-permissions/): presenters choose what guests can use (Open, Webinar and Private presets), the server owner locks features with `POLICY_*`
- 🔌 REST API · Slack & Mattermost · Embeddable [iframe](https://docs.mirotalk.com/mirotalk-p2p/integration/#iframe) & [widget](https://docs.mirotalk.com/mirotalk-p2p/integration/#widgets-integration) · 133 languages

**[See all features →](https://docs.mirotalk.com/overview/)**

</details>

<details open>
<summary>⚡ Quick start</summary>

<br/>

**Start in 6 commands:**

```bash
git clone https://github.com/miroslavpejic85/mirotalk.git
cd mirotalk
cp .env.template .env
cp app/src/config.template.js app/src/config.js
npm install
npm start
```

Open [http://localhost:3000](http://localhost:3000) - done!

</details>

<details>
<summary>🐳 Docker</summary>

<br/>

![docker](public/images/docker.png)

**Prerequisites:** Install [Docker Engine](https://docs.docker.com/engine/install/) and [Docker Compose](https://docs.docker.com/compose/install/) - Image available on [Docker Hub](https://hub.docker.com/r/mirotalk/p2p)

```bash
git clone https://github.com/miroslavpejic85/mirotalk.git
cd mirotalk
cp .env.template .env
cp app/src/config.template.js app/src/config.js
cp docker-compose.template.yml docker-compose.yml
docker-compose pull    # optional: pull official image
docker-compose up      # add -d to run in background
```

Open [http://localhost:3000](http://localhost:3000) - done!

> **Note:**
> Edit `app/src/config.js`, `.env`, and `docker-compose.yml` to customize your setup.

> **Updating?** No fresh install needed: `git pull`, run `./scripts/sync-env.sh` to add new options to your `.env`, then `docker-compose pull && docker-compose up -d` - see [Updates](https://docs.mirotalk.com/mirotalk-p2p/updates/).

</details>

<details>
<summary>🖼️ Camera backgrounds</summary>

In **Settings > Video > Background**, select **Off**, **Blur**, or **Image**. Local PNG, JPEG, and WebP images up to 10 MB are processed in your browser and are not uploaded. Effects appear in your camera preview, outgoing camera video, and camera recordings. Screen sharing remains unaffected, including when sharing your camera and screen together.

Background controls are also available in prejoin and the quick video menu. Select **Image**, then use the file picker (or **Choose image** in the quick video menu) to choose or replace an image. The selected filename stays synchronized between prejoin and Video settings.

Effect output is capped at 1280 x 720 and follows the camera frame rate (up to 30 FPS), or 15 FPS when effects fall back to the main thread. Off uses the original camera track without processing. Performance varies by device; background tabs may throttle rendering.

</details>

<details>
<summary>🎯 Auto framing</summary>

Turn on **Settings > Video > Auto framing** (also in prejoin and the quick video menu) to keep you centered in the frame as you move, with or without a camera background. Faces are found in your browser with the MediaPipe Face Detector (about 1 MB, downloaded on first use); no video leaves your device for processing.

The camera is cropped with a head-and-shoulders zoom (at most 2x, 1.6x on phones), in the same aspect ratio. When several people are in view, everyone is kept in the frame. Small moves don't move the frame, bigger ones are eased smoothly, and when nobody is in view the frame zooms back out after a moment. The choice is remembered for your next meetings and only applies to your own camera.

</details>

<details>
<summary>📚 Documentation</summary>

<br/>

For detailed guides and references, visit the **[official documentation](https://docs.mirotalk.com)**:

- [Our Story](https://docs.mirotalk.com/story/)
- [About](https://docs.mirotalk.com/mirotalk-p2p/)
- [Self-Hosting Guide](https://docs.mirotalk.com/mirotalk-p2p/self-hosting/)
- [Automation-scripts](https://docs.mirotalk.com/scripts/about/)
- [Configurations](https://docs.mirotalk.com/mirotalk-p2p/configurations/)
- [Rebranding](https://docs.mirotalk.com/mirotalk-p2p/rebranding/)
- [Host Protection Mode](https://docs.mirotalk.com/mirotalk-p2p/host-protection/)
- [Integration](https://docs.mirotalk.com/mirotalk-p2p/integration/)
- [Direct Room Join](https://docs.mirotalk.com/mirotalk-p2p/join-room/)
- [REST API Documentation](https://docs.mirotalk.com/mirotalk-p2p/api/)
- [Ngrok](https://docs.mirotalk.com/mirotalk-p2p/ngrok/)
- [Updates](https://docs.mirotalk.com/mirotalk-p2p/updates/)
- [WebHook](https://docs.mirotalk.com/mirotalk-p2p/webhook/)

</details>

> [!TIP]
> **Recommended for production: [Netcup Root Server](https://www.netcup.com/en/?ref=309627)**. Dedicated CPU cores, plenty of RAM, and fast storage at the best price-to-performance. It's our top pick for running MiroTalk in production.

<details open>
<summary>☁️ Recommended Hosting Providers</summary>

<br/>

| Provider                                                                                                                            | Why we recommend it                                                                                                                                                                                                                             |
| ----------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| <a href="https://www.netcup.com/en/?ref=309627"><img src="public/sponsors/Netcup.png" alt="Netcup" width="200"></a>                 | **[Netcup](https://www.netcup.com/en/?ref=309627)**<br />⭐ **Recommended for production.** Dedicated root servers with the best price-to-performance, powerful and reliable.<br />**[⭐ Get Netcup →](https://www.netcup.com/en/?ref=309627)** |
| <a href="https://www.cloudron.io/"><img src="public/sponsors/Cloudron.png" alt="Cloudron" width="200"></a>                          | **[Cloudron](https://www.cloudron.io/)**<br />One-click install from the [Cloudron App Store](https://www.cloudron.io/store/index.html). Automates deployment, updates, backups, and user management.                                           |
| <a href="https://www.hetzner.com"><img src="public/sponsors/Hetzner.png" alt="Hetzner" width="200"></a>                             | **[Hetzner](https://www.hetzner.com/cloud)**<br />High-performance cloud servers and dedicated root servers with top-tier reliability. Powers our live demo.                                                                                    |
| <a href="https://hostinger.com/?REFERRALCODE=MIROTALK"><img src="public/advertisers/Hostinger.png" alt="Hostinger" width="200"></a> | **[Hostinger](https://hostinger.com/?REFERRALCODE=MIROTALK)**<br />Fast, reliable hosting with 24/7 support and great performance.                                                                                                              |

To set up your own instance of `MiroTalk P2P` on a dedicated cloud server, please refer to our comprehensive [self-hosting documentation](https://docs.mirotalk.com/mirotalk-p2p/self-hosting/).

</details>

<details>
<summary>🙏 Credits</summary>

<br/>

- ianramzy (html [template](https://cruip.com/demos/neon/))
- vasanthv (webrtc-logic)
- fabric.js (whiteboard)
- [Quill](https://quilljs.com/) (editor)
- [MediaPipe](https://ai.google.dev/edge/mediapipe) (face tracking, segmentation) · [Three.js](https://threejs.org) (3D accessories)
- [DiceBear](https://www.dicebear.com/) (random avatars)
- [Image by ddraw on Freepik](https://www.freepik.com/free-vector/collection-female-male-avatars_1105371.htm) (avatar illustrations)

</details>

<details>
<summary>🤝 Contributing</summary>

<br/>

Contributions are welcome and greatly appreciated! Whether it's bug fixes, features, or documentation - every contribution helps.

1. Fork the repository
2. Create your feature branch
3. Run `npm run lint` & `npm run test` before committing
4. Submit a pull request

Have questions? Join our [Discord community](https://discord.gg/rgGYfeYW3N)!

</details>

<details>
<summary>📄 License</summary>

<br/>

[![AGPLv3](public/images/AGPLv3.png)](LICENSE)

MiroTalk P2P is free and open-source under the terms of AGPLv3 (GNU Affero General Public License v3.0). Please `respect the license conditions`, In particular `modifications need to be free as well and made available to the public`. Get a quick overview of the license at [Choose an open source license](https://choosealicense.com/licenses/agpl-3.0/).

To use MiroTalk P2P in a closed-source, rebranded, or commercial product, get a one-time fee license from the [MiroTalk P2P page](https://docs.mirotalk.com/sites/p2p/):

- **Regular License**: private source code and rebranding for one end product where end users are not charged.
- **Extended License**: private source code and rebranding for one end product where end users can be charged for access.

Choose your license first, then [compare licenses & prices](https://docs.mirotalk.com/license/) to pick the best fit for your project.

</details>

<details open>
<summary>❤️ Support the project</summary>

<br/>

Do you find MiroTalk P2P indispensable for your needs? Join us in supporting this transformative project by [becoming a backer or sponsor](https://github.com/sponsors/miroslavpejic85). By doing so, not only will your logo prominently feature here, but you'll also drive the growth and sustainability of MiroTalk P2P. Your support is vital in ensuring that this valuable platform continues to thrive and remain accessible for all. Make an impact - back MiroTalk P2P today and be part of this exciting journey!

| Sponsor                                                                                                                                                                                                                                                            | What they do                                                                                                                                                           |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| <a href="https://evoplat.com"><img src="public/sponsors/EvoPlat.png" alt="EvoPlat" width="200"></a>                                                                                                                                                                | **[EvoPlat](https://evoplat.com)**<br />Production-ready Next.js SaaS starter with authentication, payments, AI chat, cloud storage and admin panel.                   |
| <a href="https://cloudron.io"><img src="public/sponsors/Cloudron.png" alt="Cloudron" width="200"></a>                                                                                                                                                              | **[Cloudron](https://cloudron.io)**<br />Complete solution for self-hosting web apps on your own server, keeping them up-to-date and secure.                           |
| <a href="https://effectssdk.ai/"><picture><source media="(prefers-color-scheme: dark)" srcset="public/sponsors/EffectsSDK-logo.png"><img src="public/sponsors/EffectsSDK.png" alt="EffectsSDK" width="200"></picture></a>                                          | **[EffectsSDK](https://effectssdk.ai/)**<br />On-device SDK for virtual backgrounds, blur, auto-framing and AI noise cancellation on web, mobile and desktop.          |
| <a href="https://www.netcup.com/en/?ref=309627"><img src="public/sponsors/Netcup.png" alt="Netcup" width="200"></a>                                                                                                                                                | **[Netcup](https://www.netcup.com/en/?ref=309627)**<br />⭐ **Our pick for running MiroTalk in production.** Dedicated root servers, web hosting and domains.          |
| <a href="https://www.questionpro.com"><img src="public/sponsors/QuestionPro.png" alt="QuestionPro" width="200"></a>                                                                                                                                                | **[QuestionPro](https://www.questionpro.com)**<br />Online survey software to create, send and analyze surveys, with ready-made templates.                             |
| <a href="https://www.testmuai.com/?utm_medium=sponsor&utm_source=mirotalk"><picture><source media="(prefers-color-scheme: dark)" srcset="public/sponsors/TestMuAIWhite.svg"><img src="public/sponsors/TestMuAIBlack.svg" alt="TestMuAI" width="200"></picture></a> | **[TestMuAI](https://www.testmuai.com/?utm_medium=sponsor&utm_source=mirotalk)**<br />AI testing platform for web and mobile apps and AI agents (formerly LambdaTest). |
| <a href="https://www.browserstack.com"><img src="public/sponsors/BrowserStack.png" alt="BrowserStack" width="200"></a>                                                                                                                                             | **[BrowserStack](https://www.browserstack.com)**<br />App and cross-browser testing on real browsers and real iOS and Android devices.                                 |
| <a href="https://crystalsound.ai"><img src="public/sponsors/CrystalSound.png" alt="CrystalSound" width="200"></a>                                                                                                                                                  | **[CrystalSound](https://crystalsound.ai)**<br />Noise cancellation, screen recording and meeting minutes for virtual meetings.                                        |
| <a href="https://www.liveavatar.com/?utm_medium=sponsership&utm_campaign=mirotalk"><img src="public/sponsors/LiveAvatarByHeyGen.png" alt="LiveAvatar" width="200"></a>                                                                                             | **[LiveAvatar](https://www.liveavatar.com/?utm_medium=sponsership&utm_campaign=mirotalk)**<br />Real-time avatar API for AI agents, by HeyGen.                         |
| <a href="https://www.apismart.ai"><img src="public/sponsors/ApiSmart.png" alt="ApiSmart" width="200"></a>                                                                                                                                                          | **[ApiSmart](https://www.apismart.ai)**<br />Unified API for leading language, image and video AI models, with smart routing and automatic failover.                   |

</details>

<details>
<summary>🙏 Past Sponsors</summary>

<br/>

We are grateful to our past sponsors for their support!

|                                                                              |                                           |                                                                         |
| ---------------------------------------------------------------------------- | ----------------------------------------- | ----------------------------------------------------------------------- |
| [![Hetzner](public/sponsors/HetznerLogo.png)](https://www.hetzner.com/cloud) | ![Kiquix](public/sponsors/KiquixLogo.png) | [![BroadcastX](public/sponsors/BroadcastX.png)](https://broadcastx.de/) |
| [![LuvLounge](public/sponsors/LuvLounge.png)](https://luvlounge.ca)          |                                           |                                                                         |

</details>

<details>
<summary>📢 Advertisers</summary>

---

| Advertiser                                                                                                                          | What they do                                                                                                                           |
| ----------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| <a href="https://hostinger.com/?REFERRALCODE=MIROTALK"><img src="public/advertisers/Hostinger.png" alt="Hostinger" width="200"></a> | **[Hostinger](https://hostinger.com/?REFERRALCODE=MIROTALK)**<br />Web hosting, domains, email and an AI website builder in one place. |
| <a href="https://rambox.app?via=mirotalk"><img src="public/advertisers/RamboxLogo.png" alt="Rambox" width="200"></a>                | **[Rambox](https://rambox.app?via=mirotalk)**<br />Desktop workspace that brings all your work apps and accounts together.             |

---

</details>

<details open>
<summary>✨ EffectsSDK</summary>

<a href="https://effectssdk.ai/"><picture><source media="(prefers-color-scheme: dark)" srcset="public/sponsors/EffectsSDK-logo.png"><img src="public/sponsors/EffectsSDK.png" alt="EffectsSDK" width="200"></picture></a>

Enhance your video conferencing with **advanced virtual backgrounds** and **noise suppression**. EffectsSDK offers powerful SDKs and plugins for fast integration.

- 🎥 [AI Video Effects Extension](https://chromewebstore.google.com/detail/effetti-webcam-ai-+-regis/iedbphhbpflhgpihkcceocomcdnemcbj): Virtual backgrounds and effects for your webcam
- 🔊 [Noise Cancelling Extension](https://chromewebstore.google.com/detail/noise-cancelling-app/njmhcidcdbaannpafjdljminaigdgolj): Clearer audio with background noise reduction
- 🛠️ [Integrate EffectsSDK](https://github.com/EffectsSDK): SDKs and plugins for custom solutions

</details>

<br />

---

This project is tested with [BrowserStack](https://www.browserstack.com).

---

<p align="center">🌐 Explore the full MiroTalk suite (SFU, P2P, RND, BRO, C2C, WEB, CME, LK, ADM) → <a href="https://docs.mirotalk.com/sites/overview/"><strong>Overview</strong></a> · <a href="https://docs.mirotalk.com/sites/projects/"><strong>Which one should I choose?</strong></a></p>

---

<p align="center">
  Built with ❤️ by <a href="https://www.linkedin.com/in/miroslav-pejic-976a07101/">Miroslav</a> and the open-source community
</p>

<p align="center">
  <a href="https://www.star-history.com/#miroslavpejic85/mirotalk&type=date&legend=top-left">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/chart?repos=miroslavpejic85/mirotalk&type=date&theme=dark&legend=top-left" />
      <source media="(prefers-color-scheme: light)" srcset="https://api.star-history.com/chart?repos=miroslavpejic85/mirotalk&type=date&legend=top-left" />
      <img alt="Star History Chart" src="https://api.star-history.com/chart?repos=miroslavpejic85/mirotalk&type=date&legend=top-left" />
    </picture>
  </a>
</p>

<h2 align="center">Contributors</h2>

<p align="center">Thanks to all the amazing people who have contributed to MiroTalk P2P 💙</p>

<p align="center">
  <a href="https://github.com/miroslavpejic85/mirotalk/graphs/contributors">
    <img src="https://contrib.rocks/image?repo=miroslavpejic85/mirotalk" />
  </a>
</p>
