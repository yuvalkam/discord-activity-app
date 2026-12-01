import './index.css';

function element<T extends HTMLElement>(selector: string): T {
  const node = document.querySelector<T>(selector);
  if (!node) throw new Error(`Missing UI element: ${selector}`);
  return node;
}
const activityButtons = document.querySelectorAll<HTMLButtonElement>('.activity');
const startButton = element<HTMLButtonElement>('#start-activity');
const kickButton = element<HTMLButtonElement>('#start-kick');
const testButton = element<HTMLButtonElement>('#test-kick');
const channelInput = element<HTMLInputElement>('#kick-channel');
const activityDetails = element<HTMLInputElement>('#activity-details');
const activityStatus = element('#activity-status');
const kickStatus = element('#kick-status');
const activityTimer = element('#activity-timer');
let selectedActivity = '';
let running = false;
let monitoring = false;
let testing = false;
let startedAt = 0;
let busy = false;

activityButtons.forEach(button => button.addEventListener('click', () => {
  activityButtons.forEach(item => item.classList.remove('selected'));
  button.classList.add('selected');
  selectedActivity = button.dataset.activity || '';
}));
function render() {
  startButton.textContent = running ? 'Stop Activity' : 'Start Activity';
  kickButton.textContent = monitoring && !testing ? 'Stop Kick Monitoring' : 'Start Kick Monitoring';
  testButton.textContent = testing ? 'Stop Test' : 'Test Kick Presence (not live)';
  testButton.disabled = busy;
  startButton.disabled = busy;
  kickButton.disabled = busy;
  channelInput.disabled = busy || monitoring;
  if (!running) activityTimer.textContent = '00:00:00';
}
async function action(task: () => Promise<void>, status: HTMLElement) {
  if (busy) return;
  busy = true; render();
  try { await task(); }
  catch (error) { status.textContent = error instanceof Error ? error.message : 'The request failed.'; }
  finally { busy = false; render(); }
}
function check(result: ActivityResult) {
  if (!result.ok) throw new Error(result.error || 'Could not update Discord.');
}
startButton.addEventListener('click', () => void action(async () => {
  if (running) {
    check(await window.discordActivity.stop());
    running = false;
    activityStatus.textContent = 'No activity is running';
  } else {
    if (!selectedActivity) throw new Error('Choose an activity first.');
    check(await window.discordActivity.start({ activity: selectedActivity, details: activityDetails.value.trim() }));
    running = true; monitoring = false; testing = false; startedAt = Date.now();
    kickStatus.textContent = 'Kick monitoring is stopped.';
    activityStatus.textContent = `Currently running: ${selectedActivity}`;
  }
}, activityStatus));
kickButton.addEventListener('click', () => void action(async () => {
  if (monitoring && !testing) {
    check(await window.discordActivity.stop());
    monitoring = false;
    kickStatus.textContent = 'Kick monitoring is stopped.';
  } else {
    check(await window.discordActivity.startKick(channelInput.value));
    running = false;
    activityStatus.textContent = 'Focus activity paused for Kick monitoring.';
    const status = await window.discordActivity.kickStatus();
    monitoring = status.active; testing = !!status.testMode; kickStatus.textContent = status.message;
  }
}, kickStatus));
testButton.addEventListener('click', () => void action(async () => {
  if (testing) {
    check(await window.discordActivity.stop());
    testing = false; monitoring = false;
    kickStatus.textContent = 'Test stopped. Discord activity cleared.';
  } else {
    check(await window.discordActivity.testKick(channelInput.value));
    running = false;
    activityStatus.textContent = 'Focus activity stopped for the Discord presence test.';
    const status = await window.discordActivity.kickStatus();
    monitoring = status.active; testing = !!status.testMode;
    kickStatus.textContent = status.message;
  }
}, kickStatus));
setInterval(() => {
  if (running) {
    const seconds = Math.floor((Date.now() - startedAt) / 1000);
    activityTimer.textContent = [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
      .map(value => value.toString().padStart(2, '0')).join(':');
  }
}, 1000);
async function refreshStatus() {
  try {
    if (!busy) {
      const status = await window.discordActivity.kickStatus();
      testButton.hidden = !status.testAvailable;
      if (!busy && (status.active || monitoring)) {
        monitoring = status.active;
        testing = !!status.testMode;
        if (monitoring) running = false;
        kickStatus.textContent = status.message; render();
      }
    }
  } catch { /* A closing window may no longer have an IPC connection. */ }
  setTimeout(refreshStatus, 2000);
}
void refreshStatus();
