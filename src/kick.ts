import type { Presence } from 'discord-rpc';

export function normalizeChannel(value: unknown): string {
  if (typeof value !== 'string') throw new Error('Enter your Kick channel name or URL.');
  let slug = value.trim();
  if (/^https?:\/\//i.test(slug)) {
    const url = new URL(slug);
    if (url.protocol !== 'https:' || !['kick.com', 'www.kick.com'].includes(url.hostname)
      || url.port || url.username || url.password || url.search || url.hash) {
      throw new Error('Use an HTTPS kick.com channel URL.');
    }
    slug = url.pathname.replace(/^\//, '').replace(/\/$/, '');
  }
  if (!/^[a-zA-Z0-9_-]{1,25}$/.test(slug)) throw new Error('Enter a valid Kick channel name.');
  return slug.toLowerCase();
}

export interface KickStream {
  live: boolean;
  title: string;
  startedAt?: Date;
}

export function parseChannel(payload: unknown, slug: string): KickStream {
  const data = (payload as { data?: Array<{ slug?: string; stream_title?: string;
    stream?: { is_live?: boolean; start_time?: string } }> })?.data;
  if (!Array.isArray(data)) throw new Error('Kick returned an invalid channel response.');
  const channel = data.find(item => item?.slug?.toLowerCase() === slug);
  if (!channel) throw new Error('Kick channel not found. Check the channel name.');
  if (typeof channel.stream?.is_live !== 'boolean') throw new Error('Kick returned an invalid stream status.');
  const start = new Date(channel.stream.start_time || '');
  return { live: channel.stream.is_live,
    title: typeof channel.stream_title === 'string' ? channel.stream_title : '',
    startedAt: Number.isFinite(start.getTime()) && start.getTime() <= Date.now() ? start : undefined };
}

export function kickPresence(slug: string, stream: KickStream): Presence {
  const title = stream.title.trim() || `Live at kick.com/${slug}`;
  return {
    details: 'Streaming on Kick',
    state: title.length < 2 ? `${title} · Kick` : Array.from(title).slice(0, 128).join(''),
    ...(stream.startedAt ? { startTimestamp: stream.startedAt } : {}),
    buttons: [{ label: 'Watch the Live', url: `https://kick.com/${slug}` }],
    instance: false,
  };
}

type Fetch = (url: string, options?: RequestInit) => Promise<Response>;

// Credentials remain in the main process and are never stored in the renderer.
export class KickApi {
  private token = '';
  private expiresAt = 0;
  constructor(private fetch: Fetch, private env: NodeJS.ProcessEnv) {}

  private async request(url: string, options: RequestInit = {}): Promise<Response> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    try {
      const response = await this.fetch(url, { ...options, signal: controller.signal });
      // Consume the body under the same timeout as the request.
      const body = await response.text();
      return new Response(body, { status: response.status });
    } catch {
      throw new Error('Could not reach Kick. Check your connection; monitoring will retry.');
    } finally { clearTimeout(timeout); }
  }

  private async accessToken(): Promise<string> {
    if (this.env.KICK_ACCESS_TOKEN) return this.env.KICK_ACCESS_TOKEN;
    if (this.token && Date.now() < this.expiresAt) return this.token;
    if (!this.env.KICK_CLIENT_ID || !this.env.KICK_CLIENT_SECRET) {
      throw new Error('Set KICK_CLIENT_ID and KICK_CLIENT_SECRET before launching the app (see README).');
    }
    const response = await this.request('https://id.kick.com/oauth/token', {
      method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ grant_type: 'client_credentials',
        client_id: this.env.KICK_CLIENT_ID, client_secret: this.env.KICK_CLIENT_SECRET }).toString(),
    });
    if (!response.ok) throw new Error(`Kick authentication failed (${response.status}). Check your credentials.`);
    const data = await response.json();
    if (typeof data.access_token !== 'string' || !data.access_token || !Number.isFinite(data.expires_in)) {
      throw new Error('Kick returned an invalid authentication response.');
    }
    this.token = data.access_token;
    this.expiresAt = Date.now() + Math.max(0, data.expires_in - 60) * 1000;
    return this.token;
  }

  async channel(slug: string): Promise<KickStream> {
    for (let attempt = 0; attempt < 2; attempt++) {
      const token = await this.accessToken();
      const response = await this.request(`https://api.kick.com/public/v1/channels?slug=${encodeURIComponent(slug)}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (response.status === 401 && !this.env.KICK_ACCESS_TOKEN && attempt === 0) {
        this.token = ''; continue;
      }
      if (!response.ok) throw new Error(`Kick request failed (${response.status}). Check credentials or try again later.`);
      return parseChannel(await response.json(), slug);
    }
    throw new Error('Kick authentication failed.');
  }
}

export interface MonitorStatus { active: boolean; message: string; testMode?: boolean }

export class KickMonitor {
  status: MonitorStatus = { active: false, message: 'Kick monitoring is stopped.' };
  private generation = 0;
  private timer?: ReturnType<typeof setTimeout>;
  private pending: Promise<void> = Promise.resolve();
  constructor(private read: (slug: string) => Promise<KickStream>,
    private publish: (presence: Presence) => Promise<unknown>,
    private clear: () => Promise<unknown>, private interval = 30000) {}

  async start(slug: string): Promise<void> {
    await this.stop();
    this.status = { active: true, message: 'Checking Kick…' };
    this.poll(slug, this.generation);
    await this.pending;
  }

  async test(slug: string): Promise<void> {
    await this.stop();
    await this.publish(kickPresence(slug, {
      live: true, title: 'Test mode — not live', startedAt: new Date(),
    }));
    this.status = { active: true, testMode: true,
      message: `Test mode — not live. Showing kick.com/${slug} on Discord. Click Stop Test when finished.` };
  }

  async stop(): Promise<void> {
    this.generation++;
    clearTimeout(this.timer);
    this.status = { active: false, message: 'Kick monitoring is stopped.' };
    await this.pending;
    await this.clear();
  }

  private poll(slug: string, generation: number): void {
    this.pending = (async () => {
      try {
        const stream = await this.read(slug);
        if (generation !== this.generation) return;
        if (stream.live) await this.publish(kickPresence(slug, stream));
        else await this.clear();
        if (generation !== this.generation) return;
        this.status = { active: true, message: stream.live
          ? `Streaming on Kick · ${slug} — ${stream.title || 'Live'}`
          : `${slug} is offline. Waiting for the next live stream…` };
      } catch (error) {
        if (generation !== this.generation) return;
        let message = error instanceof Error ? error.message : 'Could not check Kick.';
        try { await this.clear(); } catch { message += ' Discord could not clear the previous activity.'; }
        if (generation !== this.generation) return;
        this.status = { active: true, message: `${message} Retrying in ${this.interval / 1000}s.` };
      } finally {
        if (generation === this.generation) {
          this.timer = setTimeout(() => this.poll(slug, generation), this.interval);
        }
      }
    })();
  }
}
