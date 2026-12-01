declare module '*.css';
interface ActivityData { activity: string; details?: string }
declare module 'electron-squirrel-startup' {
  const startup: boolean;
  export default startup;
}
interface ActivityResult { ok: boolean; error?: string }
interface Window {
  discordActivity: {
    start: (data: ActivityData) => Promise<ActivityResult>;
    stop: () => Promise<ActivityResult>;
    startKick: (channel: string) => Promise<ActivityResult>;
    testKick: (channel: string) => Promise<ActivityResult>;
    kickStatus: () => Promise<{ active: boolean; message: string; testMode?: boolean; testAvailable: boolean }>;
  };
}
