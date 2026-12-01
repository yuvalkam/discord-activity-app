# Discord Focus Activity Manager

## Kick live presence

Enter your Kick channel name (or `https://kick.com/your-channel`) and select **Start Kick Monitoring**. The app checks immediately and then every 30 seconds. While live, your Discord profile activity shows **Streaming on Kick**, the stream title, the stream's start time when available, and a **Watch the Live** button linking directly to your channel. When offline, it clears the activity and keeps waiting for your next stream. API errors clear stale presence and retry; the app displays connection or configuration errors.

Discord's [Streaming activity type](https://github.com/discord/discord-api-docs/blob/main/developers/events/gateway-events.mdx#activity-object) only accepts Twitch and YouTube URLs. This feature uses normal Rich Presence details and a link button; it does **not** provide the native purple Streaming badge or a native Kick account connection. The application name above the details is controlled by your Discord developer application. No Discord user token or self-bot is used.

### Setup (Windows / PowerShell)

1. Install Node.js 22 or newer and run `npm ci` in this repository.
2. Open Discord desktop and enable activity sharing in Discord's privacy settings.
3. Create your own app in [Kick Developer settings](https://kick.com/settings/developer). Obtain its client ID and client secret following the [Kick setup documentation](https://docs.kick.com/getting-started/kick-apps-setup).
4. Set the following environment variables in the same PowerShell window used to launch the app (replace placeholders locally):

```powershell
$env:KICK_CLIENT_ID = 'your-kick-client-id'
$env:KICK_CLIENT_SECRET = 'your-kick-client-secret'
# Optional: use your own Discord developer application ID.
$env:DISCORD_CLIENT_ID = 'your-discord-application-id'
# Optional: override the project's Streaming on Kick application ID.
$env:KICK_DISCORD_CLIENT_ID = 'your-kick-discord-application-id'
npm start
```

Omit `DISCORD_CLIENT_ID` to use the project's existing application ID. The app obtains and renews a Kick app access token with the [client credentials flow](https://docs.kick.com/getting-started/generating-tokens-oauth2-flow). Alternatively, set `KICK_ACCESS_TOKEN` to an existing app token (or user token with `channel:read`); this takes precedence and must be replaced manually when it expires. Authentication and [channel requests](https://docs.kick.com/apis/channels) run only in the Electron main process. Credentials are not saved by the app. Do not commit them or bundle a shared client secret into a distributed executable. This setup is intended for users supplying their own Kick developer credentials. `.env` files are not loaded automatically.

5. Enter your channel and start monitoring. Keep both apps open while streaming. Focus mode and Kick monitoring are mutually exclusive; starting one stops the other. Stopping Kick does not resume a previous focus session. Closing the app on Windows stops monitoring; on macOS use Quit to stop the background app.

### Separate Discord application names

Kick defaults to the project's **Streaming on Kick** application (`1577396948724482312`); no Discord environment variable is needed for normal use or test mode. To use your own application, create it in the [Discord Developer Portal](https://discord.com/developers/applications) and set its public **Application ID** in `KICK_DISCORD_CLIENT_ID`. Do not use a bot token or client secret. The existing `DISCORD_CLIENT_ID` remains the focus application (defaults to the project's **focus on** ID). The same desktop app switches RPC clients and clears the previous activity when changing modes. Kick never falls back to the focus ID. Discord controls the displayed application name; the activity type remains **Playing**. No new application ID is needed for each channel.

### Testing

To check the Discord profile without broadcasting, launch with `npm start`, enter your Kick channel, and click **Test Kick Presence (not live)**. No Kick API credentials are needed. The activity displays **Streaming on Kick**, **Test mode — not live**, and your channel link. View it from another Discord account and click **Watch the Live**. Click **Stop Test** to clear it. Starting a focus session or real monitoring also replaces the test. This development-only control is hidden and rejected in packaged builds; it does not verify Kick live detection.

```sh
npm run typecheck
npm run lint
npm test
npm run package
```

Tests use mocked Kick and Discord responses to cover channel validation, token renewal, live/offline transitions, errors, and stopping during a pending request. For an end-to-end check, use real Kick credentials, start a broadcast, view your profile from another Discord account, verify the **Watch the Live** destination, and end the broadcast. Allow one polling interval for updates. This external-account check cannot be replaced by the mocked tests.

---

A desktop application built with **Electron**, **TypeScript**, and **Discord Rich Presence** that allows users to update their Discord activity with custom focus sessions.

The application enables users to select an activity, enter a custom description, track the session duration with a built-in timer, and automatically update their Discord Rich Presence.

---
Discord Activity App UI

clean app with pure HTML and CSS With framework of typescript 

![Discord Activity Preview](discordapp_pic.png)

# 📋 Overview

Discord Focus Activity Manager is designed for students, developers, and anyone who wants to share what they are currently focusing on directly through Discord.

Instead of manually changing a Discord status, the application allows users to:

- Select a predefined activity
- Add a custom description
- Start and stop a focus session
- Automatically synchronize the activity with Discord Rich Presence

The project demonstrates Desktop Application Development using Electron, IPC communication between processes, TypeScript, and Discord RPC integration.

---

# ✨ Features

- 📚 Multiple predefined focus activities
  - Studying
  - Reading
  - Coding
  - Break

- ✏️ Custom activity description

- ▶️ Start / Stop focus session

- ⏱️ Live activity timer

- 🎯 Discord Rich Presence integration

- 🔄 Real-time activity updates

- 💻 Modern Electron desktop application

- ⚡ IPC communication between Renderer and Main Process

---

# 🗂️ Project Structure

```text
├── src
│   ├── index.ts            # Electron Main Process
│   ├── preload.ts          # Secure IPC bridge
│   ├── renderer.ts         # Application logic
│   ├── index.html          # User interface
│   ├── index.css           # Application styling
│   └── global.d.ts         # TypeScript declarations
│
├── package.json
├── tsconfig.json
├── forge.config.ts
└── README.md
```

---

# 🖥️ User Workflow

1. Launch the application

2. Select one of the available activities

- 📚 Studying
- 📖 Reading
- 💻 Coding
- ☕ Break

3. Enter a custom description

Example:

```text
Learning TypeScript
```

4. Press **Start Activity**

The application will:

- Start the session timer
- Update the application status
- Send the activity to Discord Rich Presence

Discord example:

```text
Focus On
Studying
Learning TypeScript
```

5. Press **Stop Activity**

The application will:

- Stop the timer
- Clear the Discord Rich Presence
- Reset the application status

---

# 🛠 Technologies

- Electron
- TypeScript
- HTML5
- CSS3
- Discord RPC
- Electron IPC
- Webpack

---

# 🏗 Architecture

```text
User Interface (Renderer)

        │

        ▼

Preload (Secure Context Bridge)

        │

        ▼

Electron IPC

        │

        ▼

Main Process

        │

        ▼

Discord Rich Presence
```

The Renderer process never communicates directly with Discord.

All Discord communication is handled securely through Electron's Main Process using IPC.

---

# 🔒 Security

The project follows Electron's recommended architecture:

- Context Isolation enabled
- Node Integration disabled
- Secure IPC communication
- Preload API using Context Bridge

---

# 🚀 Current Version

Current capabilities:

- Activity selection
- Custom description
- Start / Stop sessions
- Live timer
- Discord Rich Presence synchronization
- IPC communication between Renderer and Main Process

---

# 📚 Learning Goals

This project was created to practice:

- Desktop Application Development
- Electron Architecture
- TypeScript
- IPC (Inter Process Communication)
- Discord Rich Presence
- Event-driven Programming
- UI Development
- Secure Electron Applications

---

# 🔮 Future Improvements

- Custom Discord Activity Images
- Activity History
- Session Statistics
- Configurable Themes
- Persistent User Settings
- Automatic Activity Detection
- Improved Discord Activity Display using the latest Discord SDK

---
