/**
 * @brief Main entry point for the frontend application
 * @since 0.0.0
 */

import './main.css';

const app = document.querySelector<HTMLDivElement>('#app');

const fetchMessage = async () => {
  try {
    const response = await fetch('http://localhost:8000/api/hello');
    const data = await response.json();
    return data.message;
  } catch (err) {
    return 'Error: ' + err;
  }
};

const render = async () => {
  const message = await fetchMessage();

  if (app) {
    app.innerHTML = `
      <div class="flex min-h-screen items-center justify-center bg-linear-to-br from-blue-50 to-indigo-100">
        <h1 class="text-6xl font-bold text-blue-600">
          ${message}
        </h1>
      </div>
    `;
  }
};

render();
