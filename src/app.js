const app = document.querySelector('#app');
const heading = document.createElement('h2');
const message = document.createElement('p');

heading.textContent = 'Ready to explore probability?';
message.textContent = 'Your accessible game scaffold is ready.';
app.replaceChildren(heading, message);
