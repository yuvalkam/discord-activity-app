import { app, BrowserWindow, ipcMain } from 'electron';
import RPC from 'discord-rpc';

// Electron Forge generates these paths during the build.
declare const MAIN_WINDOW_WEBPACK_ENTRY: string;
declare const MAIN_WINDOW_PRELOAD_WEBPACK_ENTRY: string;

interface ActivityData {
  activity: string;
  details?: string;
}

const clientId = '1527710506343731382';

const discordClient = new RPC.Client({
  transport: 'ipc',
});

// Handle creating/removing shortcuts on Windows.
if (require('electron-squirrel-startup')) {
  app.quit();
}

const createWindow = (): void => {
  const mainWindow = new BrowserWindow({
    height: 600,
    width: 800,

    webPreferences: {
      preload: MAIN_WINDOW_PRELOAD_WEBPACK_ENTRY,

      // Needed because the generated preload bundle uses Node features.
      sandbox: false,

      // Keeps preload and renderer in separate contexts.
      contextIsolation: true,

      // Prevents the renderer from accessing Node.js directly.
      nodeIntegration: false,
    },
  });

  mainWindow.loadURL(MAIN_WINDOW_WEBPACK_ENTRY);

  // Useful during development. Remove before the final release.
  mainWindow.webContents.openDevTools();
};

discordClient.on('ready', () => {
  console.log('Discord RPC is ready');
});

ipcMain.on(
  'start-discord-activity',
  async (_event, activityData: ActivityData) => {
    try {
      await discordClient.setActivity({
        details: activityData.activity,
        state: activityData.details || '',
        startTimestamp: new Date(),

        // This activity is not a multiplayer room users can join.
        instance: false,
      });

      console.log('Received activity data:', activityData);
    } catch (error) {
      console.error('Failed to set Discord activity:', error);
    }
  },
);

ipcMain.on('stop-discord-activity', async () => {
  try {
    await discordClient.clearActivity();
    console.log('Discord activity cleared');
  } catch (error) {
    console.error('Failed to clear Discord activity:', error);
  }
});

app.whenReady().then(async () => {
  createWindow();

  try {
    await discordClient.login({
      clientId,
    });

    console.log('Connected to Discord');
  } catch (error) {
    console.error('Failed to connect to Discord:', error);
  }

  app.on('activate', () => {
    // On macOS, recreate the window if the dock icon is clicked
    // and no windows are currently open.
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  // On macOS, applications commonly stay open until Cmd + Q.
  if (process.platform !== 'darwin') {
    app.quit();
  }
});