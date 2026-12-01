import { app, BrowserWindow, ipcMain, net } from 'electron';
import RPC from 'discord-rpc';
import squirrelStartup from 'electron-squirrel-startup';
import { KickApi, KickMonitor, normalizeChannel } from './kick';

declare const MAIN_WINDOW_WEBPACK_ENTRY: string;
declare const MAIN_WINDOW_PRELOAD_WEBPACK_ENTRY: string;

const clientId = process.env.DISCORD_CLIENT_ID || '1527710506343731382';
const discordClient = new RPC.Client({ transport: 'ipc' });
let connected = false;
const requireDiscord = () => {
  if (!connected) throw new Error('Discord is not connected. Open Discord desktop and restart this app.');
};
const kickApi = new KickApi((url, options) => net.fetch(url, options), process.env);
const kickMonitor = new KickMonitor(
  slug => kickApi.channel(slug),
  presence => { requireDiscord(); return discordClient.setActivity(presence); },
  () => { requireDiscord(); return discordClient.clearActivity(); },
);
// Serialize mode changes so a late Kick response cannot overwrite a focus session.
let commands: Promise<unknown> = Promise.resolve();
function command(task: () => Promise<void>) {
  const result = commands.then(task).then(() => ({ ok: true }),
    (error: Error) => ({ ok: false, error: error.message }));
  commands = result;
  return result;
}

if (squirrelStartup) app.quit();

const createWindow = (): void => {
  const mainWindow = new BrowserWindow({
    height: 850, width: 800,
    webPreferences: {
      preload: MAIN_WINDOW_PRELOAD_WEBPACK_ENTRY,
      sandbox: false, contextIsolation: true, nodeIntegration: false,
    },
  });
  mainWindow.loadURL(MAIN_WINDOW_WEBPACK_ENTRY);
};

discordClient.on('ready', () => { connected = true; });
discordClient.on('disconnected', () => { connected = false; });

ipcMain.handle('start-discord-activity', (_event, data: ActivityData) => command(async () => {
  requireDiscord();
  if (!data || !['studying', 'reading', 'coding', 'break'].includes(data.activity)
    || (data.details !== undefined && typeof data.details !== 'string')) {
    throw new Error('Choose a valid focus activity.');
  }
  await kickMonitor.stop();
  const state = data.details?.trim();
  await discordClient.setActivity({
    details: data.activity,
    ...(state ? { state: state.length < 2 ? `${state} · Focus` : state.slice(0, 128) } : {}),
    startTimestamp: new Date(), instance: false,
  });
}));
ipcMain.handle('stop-discord-activity', () => command(() => kickMonitor.stop()));
ipcMain.handle('start-kick-monitoring', (_event, channel: unknown) => command(async () => {
  const slug = normalizeChannel(channel);
  requireDiscord();
  await kickMonitor.start(slug);
}));
ipcMain.handle('test-kick-presence', (_event, channel: unknown) => command(async () => {
  if (app.isPackaged) throw new Error('Test presence is only available in development.');
  const slug = normalizeChannel(channel);
  requireDiscord();
  await kickMonitor.test(slug);
}));
ipcMain.handle('kick-monitor-status', () => ({ ...kickMonitor.status, testAvailable: !app.isPackaged }));

let quitting = false;
app.on('before-quit', event => {
  if (quitting) return;
  event.preventDefault();
  quitting = true;
  // Do not let a broken Discord IPC connection prevent the application from closing.
  const deadline = setTimeout(() => app.exit(), 3000);
  void command(() => kickMonitor.stop()).finally(() => {
    void discordClient.destroy().catch(() => undefined).finally(() => {
      clearTimeout(deadline); app.quit();
    });
  });
});

app.whenReady().then(async () => {
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
  try { await discordClient.login({ clientId }); }
  catch { console.error('Could not connect to Discord. Open Discord desktop and restart this app.'); }
});
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
