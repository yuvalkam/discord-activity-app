# Discord Focus Activity Manager

## Windows starter

Install Node.js 22 or newer, open Discord desktop, then double-click **Start-App.cmd**.
The starter installs dependencies on its first run and whenever the package files or
Node.js version change, then runs `npm start`. The first run needs internet access.
Keep the terminal window open while using the app; startup errors remain visible.

The starter runs the code in its own project folder. It does not switch branches,
download feature code, or configure external services. To use it with another checkout
(including the Kick feature), copy both `Start-App.cmd` and `scripts/start-app.cjs`
into that checkout, preserving their relative paths, or cherry-pick the starter commit.
Future features using the project's `npm start` command need no launcher changes.
Feature-specific environment variables must still be configured separately; launching
`Start-App.cmd` from an existing terminal inherits that terminal's environment.
No API keys or secrets belong in these launcher files.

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
