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