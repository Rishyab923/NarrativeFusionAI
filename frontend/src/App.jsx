import { BrowserRouter, Routes, Route } from "react-router-dom"; // Imports tools to handle navigation (changing URLs without reloading the page)
import "./App.css"; // Imports the global CSS styles that apply to the whole app

// Importing all the individual screen components (Pages) that users can visit
import Welcome from "./pages/Welcome"; // The landing page
import Signup from "./pages/Signup"; // The account creation page
import Login from "./pages/Login"; // The sign-in page
import OTPVerification from "./pages/OTPVerification"; // The email verification page
import Dashboard from "./pages/Dashboard"; // The main home screen after logging in
import CreateStory from "./pages/CreateStory"; // The page to start making a new story
import MyStories from "./pages/MyStories"; // The page showing past generated stories
import FilmDecision from "./pages/FilmDecision"; // The page to decide on making a full film
import ScriptInput from "./pages/ScriptInput"; // The page where users type their story idea
import GenerateImage from "./pages/GenerateImage"; // The page for AI image generation
import GenerateBgm from "./pages/GenerateBgm"; // The page for AI music generation
import AskAI from "./pages/AskAI"; // The page where users can chat with the AI

// The main App function that structures the entire website
function App() {
  return (
    // BrowserRouter wraps the app to enable URL routing
    <BrowserRouter>
      {/* Routes is a container that looks at the URL and decides which Route to show */}
      <Routes>
        {/* If the URL is exactly "/", show the Welcome component */}
        <Route path="/" element={<Welcome />} />
        
        {/* If the URL is "/signup", show the Signup component */}
        <Route path="/signup" element={<Signup />} />
        
        {/* If the URL is "/login", show the Login component */}
        <Route path="/login" element={<Login />} />
        
        {/* If the URL is "/verify-otp", show the OTP Verification component */}
        <Route path="/verify-otp" element={<OTPVerification />} />
        
        {/* Main Application Pages (accessible usually after login) */}
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/create-story" element={<CreateStory />} />
        <Route path="/my-stories" element={<MyStories />} />
        <Route path="/film-decision" element={<FilmDecision />} />
        <Route path="/ask-ai" element={<AskAI />} />
        <Route path="/script-input" element={<ScriptInput />} />

        {/* Specialized Generation Pages */}
        <Route path="/generate-images" element={<GenerateImage />} />
        <Route path="/generate-bgm" element={<GenerateBgm />} />

      </Routes>
    </BrowserRouter>
  );
}

// Exports the App component so it can be used in main.jsx
export default App;

/*
 * =====================================================================
 * SUMMARY OF App.jsx
 * =====================================================================
 * Purpose: This file serves as the "Router" or "Map" of the frontend application.
 * 
 * Main Functionality: 
 * It uses `react-router-dom` to map specific URLs (like `/login` or `/dashboard`) 
 * to their corresponding React Page components. When a user clicks a link, 
 * this file ensures the correct screen is loaded on the screen.
 * 
 * Connection: This is the central hub connecting all the individual page 
 *             components together into one cohesive website.
 * =====================================================================
 */