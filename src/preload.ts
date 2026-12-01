import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('discordActivity', {
  start: (data: ActivityData) => ipcRenderer.invoke('start-discord-activity', data),
  stop: () => ipcRenderer.invoke('stop-discord-activity'),
  startKick: (channel: string) => ipcRenderer.invoke('start-kick-monitoring', channel),
  testKick: (channel: string) => ipcRenderer.invoke('test-kick-presence', channel),
  kickStatus: () => ipcRenderer.invoke('kick-monitor-status'),
});
