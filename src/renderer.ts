import './index.css';

const activityButtons = document.querySelectorAll('.activity');

let activeButton: Element | null = null;
let selectedActivity: string | null = null;
activityButtons.forEach((button) => {
  button.addEventListener('click', () => {
    if (activeButton) {
      activeButton.classList.remove('selected');
    }

    activeButton = button;
    button.classList.add('selected');

    selectedActivity = button.getAttribute('data-activity');

    console.log(selectedActivity);
  });
});

const startButton = document.querySelector('#start-activity');
const activityStatus = document.querySelector('#activity-status');
let stopButton : Element | null = null
let isRunning = false;

const activityTimer = document.querySelector('#activity-timer');
let timerInterval: ReturnType<typeof setInterval> | null = null;

const activityDetails = document.querySelector<HTMLInputElement>('#activity-details');

startButton?.addEventListener('click', () => {
  if (stopButton == startButton && isRunning) {
    console.log(`Stopping activity: ${selectedActivity}`);
    isRunning = false;
    startButton.textContent = 'Start Activity';
    activityStatus!.textContent = 'No activity is running';
    window.discordActivity.stop();
  }
  else if (selectedActivity) {
    const details = activityDetails?.value.trim();

    const activityData = {
      activity: selectedActivity,
      details: details
    };
    window.discordActivity.start(activityData);

    console.log(`Starting activity: ${selectedActivity}`);
    isRunning = true;
    startButton.textContent = 'Stop Activity';
    activityStatus!.textContent = details     
    ? `Currently running: ${selectedActivity}: ${details}`
    : `Currently running: ${selectedActivity}`;
    
    // Here you can add the logic to start the selected activity
  } 
  else {
    console.log('No activity selected.');
  }
  stopButton = startButton;

  let seconds = 0;
  let minutes = 0;
  let hours = 0;
  if(isRunning) {
    if (!timerInterval) {
    timerInterval = setInterval(() => {
          seconds++;
          if (seconds >= 60) {
            minutes++;
            seconds = 0;
          }
          if (minutes >= 60) {
            hours++;
            minutes = 0;
          }
          if (!isRunning) {
            timerInterval && clearInterval(timerInterval);
            timerInterval = null;
            activityTimer!.textContent = '00:00:00';
            return;
          }
          activityTimer!.textContent = `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
        }, 1000);
    }
  }

});

