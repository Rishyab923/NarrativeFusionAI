import React from 'react' // Imports the core React library to use its features
import ReactDOM from 'react-dom/client' // Imports the tool that renders React code into the HTML webpage
import App from './App' // Imports the main App component, which is the root of our application

// Finds the HTML element with the ID 'root' (usually in index.html) and tells React to manage it
ReactDOM.createRoot(document.getElementById('root')).render(
  // StrictMode is a tool that highlights potential problems in an application during development
  <React.StrictMode>
    {/* Renders the main App component inside the root element */}
    <App />
  </React.StrictMode>
)

/*
 * =====================================================================
 * SUMMARY OF main.jsx
 * =====================================================================
 * Purpose: This is the entry point for the React frontend application.
 * 
 * Main Functionality: 
 * 1. It grabs the main HTML file (`index.html`).
 * 2. It injects the entire React application (starting with `App.jsx`) 
 *    into the `<div id="root"></div>` element.
 * 
 * Connection: This is where the frontend code officially "starts" when 
 *             a user opens the website in their browser.
 * =====================================================================
 */