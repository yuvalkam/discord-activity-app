import type { Presence } from 'discord-rpc';

type Mode = 'focus' | 'kick';
interface Client {
  on?(event: string, callback: () => void): unknown;
  login(options: { clientId: string }): Promise<unknown>;
  setActivity(presence: Presence): Promise<unknown>;
  clearActivity(): Promise<unknown>;
  destroy(): Promise<unknown>;
}

// Only one client publishes at a time, so switching application IDs cannot leave
// the previous mode's activity on the profile. Callers serialize mode changes.
export class DiscordPresence {
  private client?: Client;
  private mode?: Mode;
  private connected = false;
  constructor(private ids: Record<Mode, string>, private createClient: () => Client) {}

  validate(mode: Mode): void {
    if (!/^\d{17,20}$/.test(this.ids[mode])) {
      throw new Error(mode === 'kick'
        ? 'Set KICK_DISCORD_CLIENT_ID to the Application ID of your Streaming on Kick Discord app (see README).'
        : 'Set DISCORD_CLIENT_ID to a valid Discord Application ID.');
    }
    if (mode === 'kick' && this.ids.kick === this.ids.focus) {
      throw new Error('Kick needs a different Discord Application ID from focus on.');
    }
  }

  async connect(mode: Mode): Promise<void> {
    this.validate(mode);
    if (this.mode === mode && this.client && this.connected) return;
    await this.close();
    const client = this.createClient();
    client.on?.('disconnected', () => {
      if (this.client === client) this.connected = false;
    });
    try { await client.login({ clientId: this.ids[mode] }); }
    catch {
      await client.destroy().catch(() => undefined);
      throw new Error(`Could not connect the ${mode} activity to Discord. Open Discord desktop and check its Application ID.`);
    }
    this.client = client;
    this.mode = mode;
    this.connected = true;
  }

  async publish(mode: Mode, presence: Presence): Promise<unknown> {
    await this.connect(mode);
    if (!this.client) throw new Error('Discord connection is unavailable.');
    return this.client.setActivity(presence);
  }

  async clear(mode?: Mode): Promise<void> {
    if (this.client && this.connected && (!mode || this.mode === mode)) await this.client.clearActivity();
  }

  async close(): Promise<void> {
    const client = this.client;
    if (!client) return;
    try { if (this.connected) await client.clearActivity(); }
    finally {
      this.client = undefined; this.mode = undefined;
      this.connected = false;
      await client.destroy();
    }
  }
}
