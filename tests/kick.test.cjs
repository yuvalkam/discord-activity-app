const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const Module = require('node:module');
const ts = require('typescript');
const compiled = ts.transpileModule(fs.readFileSync('src/kick.ts', 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
});
const subject = new Module('kick');
subject._compile(compiled.outputText, 'kick.js');
const { normalizeChannel, parseChannel, kickPresence, KickApi, KickMonitor } = subject.exports;
const payload = live => ({ data: [{ slug: 'streamer', stream_title: 'Hello world',
  stream: { is_live: live, start_time: '2026-01-01T12:00:00Z' } }] });

test('presence test publishes a marked preview without Kick API calls and can be stopped', async () => {
  let reads = 0;
  const events = [];
  const monitor = new KickMonitor(async () => { reads++; throw Error('Must not call Kick'); },
    async presence => { events.push(presence); }, async () => { events.push('clear'); });
  try {
    await monitor.test('streamer');
    assert.equal(reads, 0);
    assert.equal(monitor.status.testMode, true);
    assert.equal(events[1].state, 'Test mode — not live');
    assert.equal(events[1].buttons[0].url, 'https://kick.com/streamer');
  } finally { await monitor.stop(); }
  assert.equal(events.at(-1), 'clear');
  assert.equal(monitor.status.active, false);
  assert.equal(monitor.status.testMode, undefined);
});

test('normalizes Kick names and rejects foreign URLs and extra paths', () => {
  assert.equal(normalizeChannel(' https://kick.com/Streamer/ '), 'streamer');
  assert.equal(normalizeChannel('Streamer'), 'streamer');
  for (const input of [null, '', 'https://kick.com.evil.test/name', 'https://kick.com/a/b',
    'https://kick.com/a?x=y', 'http://kick.com/a', 'https://user@kick.com/a', 'a b']) {
    assert.throws(() => normalizeChannel(input));
  }
});
test('distinguishes offline, missing channels and malformed responses', () => {
  assert.equal(parseChannel(payload(false), 'streamer').live, false);
  assert.throws(() => parseChannel({ data: [] }, 'streamer'), /not found/);
  assert.throws(() => parseChannel({ data: [{ slug: 'streamer' }] }, 'streamer'), /invalid stream/);
  assert.throws(() => parseChannel({}, 'streamer'), /invalid channel/);
});
test('builds supported presence with a direct Kick button and valid timestamp', () => {
  const presence = kickPresence('streamer', parseChannel(payload(true), 'streamer'));
  assert.equal(presence.details, 'Streaming on Kick');
  assert.deepEqual(presence.buttons, [{ label: 'Watch the Live', url: 'https://kick.com/streamer' }]);
  assert.equal(presence.startTimestamp.toISOString(), '2026-01-01T12:00:00.000Z');
  assert.equal(kickPresence('streamer', { live: true, title: 'a'.repeat(200) }).state.length, 128);
  assert.equal(presence.type, undefined);
});
test('uses the official API, caches tokens and renews after a 401', async () => {
  let tokens = 0;
  let requests = 0;
  const api = new KickApi(async (url, options) => {
    if (url.includes('/oauth/token')) {
      tokens++;
      assert.equal(new URLSearchParams(options.body).get('grant_type'), 'client_credentials');
      return Response.json({ access_token: `token-${tokens}`, expires_in: 3600 });
    }
    assert.equal(url, 'https://api.kick.com/public/v1/channels?slug=streamer');
    assert.equal(options.headers.Authorization, `Bearer token-${tokens}`);
    requests++;
    if (requests === 2) return new Response('{}', { status: 401 });
    return Response.json(payload(true));
  }, { KICK_CLIENT_ID: 'test', KICK_CLIENT_SECRET: 'test-secret' });
  await api.channel('streamer');
  await api.channel('streamer');
  await api.channel('streamer');
  assert.equal(tokens, 2);
  assert.equal(requests, 4);
});
test('reports missing credentials and API failures without leaking response bodies', async () => {
  await assert.rejects(new KickApi(async () => { throw Error('unexpected'); }, {}).channel('streamer'), /Set KICK_CLIENT_ID/);
  const api = new KickApi(async () => new Response('secret response', { status: 429 }), { KICK_ACCESS_TOKEN: 'secret' });
  await assert.rejects(api.channel('streamer'), /Kick request failed \(429\)/);
});
test('live -> offline -> API error -> live updates and clears presence', async () => {
  let reads = 0;
  const events = [];
  let resolveFourth;
  const fourth = new Promise(resolve => { resolveFourth = resolve; });
  const monitor = new KickMonitor(async () => {
    reads++;
    if (reads === 3) throw Error('Network unavailable');
    return { live: reads !== 2, title: 'Live' };
  }, async () => { events.push('live'); if (reads === 4) resolveFourth(); }, async () => { events.push('clear'); }, 5);
  try {
    await monitor.start('streamer');
    await fourth;
    assert.deepEqual(events.slice(0, 5), ['clear', 'live', 'clear', 'clear', 'live']);
  } finally { await monitor.stop(); }
  assert.equal(monitor.status.active, false);
});
test('stopping during an API request prevents late presence updates', async () => {
  let release;
  let began;
  const started = new Promise(resolve => { began = resolve; });
  let published = 0;
  const monitor = new KickMonitor(() => { began(); return new Promise(resolve => { release = resolve; }); },
    async () => { published++; }, async () => undefined);
  const starting = monitor.start('streamer');
  await started;
  const stopping = monitor.stop();
  release({ live: true, title: 'Late' });
  await Promise.all([starting, stopping]);
  assert.equal(published, 0);
  assert.equal(monitor.status.active, false);
});
