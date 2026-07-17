declare module '*.css';

interface ActivityData {
  activity: string;
  details?: string;
}

interface Window {
  discordActivity: {
    start: (activityData: ActivityData) => void;
    stop: () => void;
  };
}