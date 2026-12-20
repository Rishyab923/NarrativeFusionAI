import { useNavigate } from "react-router-dom"; // Hook for navigating between pages
import { motion } from "framer-motion"; // Library for smooth animations
import "./Dashboard.css"; // CSS styles for the dashboard page

export default function Dashboard() {
  // Retrieve the logged-in user's details from the browser's local storage
  const user = JSON.parse(localStorage.getItem("user"));
  
  // Hook used to redirect the user
  const nav = useNavigate();

  // Function to handle logging out
  const handleLogout = () => {
    // Remove the user data and token from local storage
    localStorage.removeItem("user");
    localStorage.removeItem("token"); // Note: good practice to also remove the token
    // Redirect back to the login page
    nav("/login");
  };

  // An array defining the different features available on the dashboard
  const cards = [
    {
      title: "Create Story",
      desc: "Generate AI cinematic scripts",
      path: "/create-story",
      emoji: "🎬",
    },
    {
      title: "My Stories",
      desc: "View saved AI stories",
      path: "/my-stories",
      emoji: "📚",
    },
    {
      title: "Film Decision",
      desc: "Predict story success",
      path: "/film-decision",
      emoji: "📊",
    },
    {
      title: "Ask AI Assistant",
      desc: "Chat with AI knowledge engine",
      path: "/ask-ai",
      emoji: "🤖",
      highlight: true, // Special flag to style this card differently
    },
  ];

  return (
    <div className="dashboard-container">

      {/* Glass-morphism style container */}
      <div className="dashboard-glass">

        {/* HEADER SECTION */}
        <div className="dashboard-header">

          <div>
            {/* Display the user's name, or 'User' if not found */}
            <h1 className="dashboard-title">
              Welcome, {user?.name || "User"} 👋
            </h1>

            {/* Display the user's email */}
            <p className="dashboard-email">
              {user?.email || "No email found"}
            </p>
          </div>

          {/* Logout Button */}
          <button className="logout-btn" onClick={handleLogout}>
            Logout
          </button>
        </div>

        {/* GRID SECTION: Maps through the 'cards' array to create buttons */}
        <div className="dashboard-grid">

          {cards.map((card, i) => (
            // framer-motion div allows hover and tap animations
            <motion.div
              key={i}
              className={`dashboard-card ${card.highlight ? "highlight" : ""}`}
              whileHover={{ scale: 1.04 }} // Zoom in slightly when hovered
              whileTap={{ scale: 0.97 }} // Shrink slightly when clicked
              onClick={() => nav(card.path)} // Navigate to the path defined in the array
            >
              {/* Display Emoji */}
              <div className="card-emoji">{card.emoji}</div>

              {/* Display Title and Description */}
              <h3>{card.title}</h3>
              <p>{card.desc}</p>

              {/* Add an 'AI' badge if the highlight flag is true */}
              {card.highlight && (
                <span className="badge">AI</span>
              )}
            </motion.div>
          ))}

        </div>

      </div>
    </div>
  );
}

/*
 * =====================================================================
 * SUMMARY OF Dashboard.jsx
 * =====================================================================
 * Purpose: This is the main hub screen that users see immediately after 
 *          logging in successfully.
 * 
 * Main Functionality: 
 * 1. Welcomes the user by retrieving their name/email from LocalStorage.
 * 2. Provides a grid of animated navigation cards to access the different 
 *    features of the platform (Create Story, My Library, Ask AI, etc.).
 * 3. Provides a secure way to log out (clearing LocalStorage).
 * 
 * Connection: This acts as the central menu. From here, users branch out 
 *             to all specific core features of the Story AI platform.
 * =====================================================================
 */