import { useState, useEffect, useRef } from "react"; // Imports core React hooks for managing state and lifecycle
import { useNavigate } from "react-router-dom"; // Imports tool to navigate between different pages programmatically
import { motion, AnimatePresence } from "framer-motion"; // Imports tools for smooth animations and transitions
import "./Welcome.css"; // Imports specific CSS styles for this Welcome page

// The main component for the landing/welcome screen
export default function Welcome() {
  const nav = useNavigate(); // Hook used to redirect the user to other pages (like /login)
  const [page, setPage] = useState(0); // State to track which slide/page of the welcome screen is currently showing
  const audioRef = useRef(null); // A reference to the HTML <audio> element to control playback

  // 🔊 Function to play the background sound safely
  const playSound = () => {
    if (audioRef.current) {
      audioRef.current.currentTime = 0; // Reset audio to the beginning
      audioRef.current.volume = 0.7; // Set volume to 70%
      // Attempt to play the audio. We use .catch() because browsers often block autoplay
      audioRef.current.play().catch(() => {
        // autoplay blocked fallback (safe ignore)
      });
    }
  };

  // Function to go to the next slide
  const next = () => {
    playSound(); // Play the transition sound
    setPage((p) => Math.min(p + 1, 4)); // Increase page number, but don't go past the last slide (index 4)
  };

  // Function to go to the previous slide
  const prev = () => {
    playSound(); // Play the transition sound
    setPage((p) => Math.max(p - 1, 0)); // Decrease page number, but don't go below the first slide (index 0)
  };

  // useEffect runs when the component first loads. Here it handles playing the background audio.
  useEffect(() => {
    let playInterval;

    // Function to try playing audio when the user interacts with the page
    const triggerAudio = () => {
      if (audioRef.current) {
        audioRef.current.volume = 0.7;
        audioRef.current.play().then(() => {
          // If successful, remove all the event listeners so it doesn't keep triggering
          window.removeEventListener("mousemove", triggerAudio);
          window.removeEventListener("click", triggerAudio);
          window.removeEventListener("keydown", triggerAudio);
          window.removeEventListener("scroll", triggerAudio);
          window.removeEventListener("touchstart", triggerAudio);
          if (playInterval) clearInterval(playInterval); // Stop the spam timer
        }).catch(() => {
          // Chrome is still blocking it
        });
      }
    };

    // Attempt standard autoplay immediately when the page loads
    if (audioRef.current) {
      audioRef.current.volume = 0.7;
      audioRef.current.play().catch(() => {
        // Browser strictly blocked background audio on load.
        // Wait for ANY user interaction, then try playing again
        window.addEventListener("mousemove", triggerAudio, { once: true });
        window.addEventListener("click", triggerAudio, { once: true });
        window.addEventListener("keydown", triggerAudio, { once: true });
        window.addEventListener("scroll", triggerAudio, { once: true });
        window.addEventListener("touchstart", triggerAudio, { once: true });

        // Spam the play request continuously: The instant Chrome grants the page permission, it will fire.
        playInterval = setInterval(triggerAudio, 800);
      });
    }

    // Cleanup function: runs when the component unmounts (user leaves the page)
    return () => {
      window.removeEventListener("mousemove", triggerAudio);
      window.removeEventListener("click", triggerAudio);
      window.removeEventListener("keydown", triggerAudio);
      window.removeEventListener("scroll", triggerAudio);
      window.removeEventListener("touchstart", triggerAudio);
      if (playInterval) clearInterval(playInterval);
    };
  }, []); // Empty dependency array [] means this effect only runs once on load

  // An array containing the HTML content for each of the 5 slides
  const pages = [
    // Slide 0: Title
    (
      <div className="welcome-glass">
        <h1 className="welcome-title">🎬 Story AI Platform</h1>
        <p className="welcome-subtitle">
          Design and Development of a Story Planning Platform powered by AI.
        </p>
        <p className="welcome-desc">
          Transform simple ideas into powerful cinematic stories.
        </p>
      </div>
    ),

    // Slide 1: Features
    (
      <div className="feature-box">
        <h2>✨ AI Content Generation</h2>
        <p>Generate scripts, images & music instantly</p>
        <ul>
          <li>📜 Script Writing</li>
          <li>🖼️ AI Images</li>
          <li>🎵 Background Music</li>
        </ul>
      </div>
    ),

    // Slide 2: Interactive aspect
    (
      <div className="feature-box">
        <h2>🎮 Interactive Decisions</h2>
        <p>Your choices shape the story</p>
        <ul>
          <li>⚔️ Kill character</li>
          <li>🛡️ Save character</li>
          <li>🔥 Destroy world</li>
        </ul>
      </div>
    ),

    // Slide 3: Language support
    (
      <div className="feature-box">
        <h2>🌍 Multi-Language Support</h2>
        <p>Global storytelling experience</p>
        <ul>
          <li>🇮🇳 Kannada</li>
          <li>🇮🇳 Hindi</li>
          <li>🌐 English</li>
        </ul>
      </div>
    ),

    // Slide 4: Call to action (Login/Signup)
    (
      <div className="welcome-glass">
        <h2 className="start-title">🚀 Start Your Journey</h2>

        <div className="welcome-buttons">
          {/* Button to navigate to the Login page */}
          <button className="login-btn" onClick={() => nav("/login")}>
            Login
          </button>

          {/* Button to navigate to the Signup page */}
          <button className="signup-btn" onClick={() => nav("/signup")}>
            Signup
          </button>
        </div>
      </div>
    ),
  ];

  // The actual UI rendered on the screen
  return (
    <div className="welcome-container">

      {/* 🔊 AUDIO FILE (Hidden element to load the sound file) */}
      <audio
        ref={audioRef}
        src="/abcd.mp3"
        preload="auto"
      />

      {/* SKIP BUTTON: Only show if we are not on the last slide */}
      {page < pages.length - 1 && (
        <button className="skip-btn" onClick={() => nav("/login")}>
          Skip
        </button>
      )}

      {/* PAGE CONTENT: AnimatePresence handles the fade-in/out animations */}
      <AnimatePresence mode="wait">
        <motion.div
          key={page} // Changing the key forces Framer Motion to animate the change
          className="page flash"
          initial={{ opacity: 0, scale: 0.9, rotateX: 10 }} // How it looks before appearing
          animate={{ opacity: 1, scale: 1, rotateX: 0 }} // How it looks when fully visible
          exit={{ opacity: 0, scale: 1.1, rotateX: -10 }} // How it looks when disappearing
          transition={{ duration: 2 }} // The animation takes 2 seconds
        >
          {/* Render the specific slide based on the current 'page' state */}
          {pages[page]}
        </motion.div>
      </AnimatePresence>

      {/* NAV BUTTONS: Previous and Next buttons */}
      <div className="nav-buttons">
        {/* Only show 'Prev' if we are not on the first slide */}
        {page > 0 && (
          <button className="nav-btn" onClick={prev}>
            ⬅ Prev
          </button>
        )}

        {/* Only show 'Next' if we are not on the last slide */}
        {page < pages.length - 1 && (
          <button className="nav-btn next" onClick={next}>
            Next ➡
          </button>
        )}
      </div>

      {/* DOTS: Visual indicators at the bottom showing which slide we are on */}
      <div className="dots">
        {pages.map((_, i) => (
          <span key={i} className={i === page ? "active" : ""}></span>
        ))}
      </div>
    </div>
  );
}

/*
 * =====================================================================
 * SUMMARY OF Welcome.jsx
 * =====================================================================
 * Purpose: This is the landing page of the application, serving as an 
 *          interactive presentation to introduce the platform's features.
 * 
 * Main Functionality: 
 * 1. Uses a carousel/slideshow format to display different feature screens.
 * 2. Implements complex browser-audio workarounds to auto-play background music.
 * 3. Uses `framer-motion` for smooth, cinematic 3D transitions between slides.
 * 4. Provides navigation paths to Login and Signup pages.
 * 
 * Connection: This is the first impression page. From here, users proceed 
 *             into the authentication flow.
 * =====================================================================
 */