import { contextBridge /*expose functions safley*/ , ipcRenderer/*send the messeges to main*/
} from 'electron';

interface ActivityData {
  activity: string;
  details?: string;
}

contextBridge.exposeInMainWorld('discordActivity', {
  start: (activityData: ActivityData) => {
    ipcRenderer.send('start-discord-activity', activityData);
  },

  stop: () => {
    ipcRenderer.send('stop-discord-activity');
  },
});