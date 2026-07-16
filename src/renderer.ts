import './index.css';
const activityButtons = document.querySelectorAll('.activity');

activityButtons.forEach((button) => {
  button.addEventListener('click', () => {
    console.log(button.textContent);
  });
});