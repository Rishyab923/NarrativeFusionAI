import { useNavigate } from "react-router-dom"; // Imports React Router's navigation hook
import { motion } from "framer-motion"; // Imports animation library for smooth UI effects
import "./CreateStory.css"; // Imports the CSS for this page

// Main component for the Story Creation landing page
export default function CreateStory() {
    const navigate = useNavigate(); // Hook to move the user between pages programmatically

    // Array containing the details for the three main generation options
    const cards = [
        {
            title: "Generate Script",
            icon: "✍️",
            desc: "Create full 8-page story scripts using AI",
            path: "/script-input", // Navigates to the script generator
        },
        {
            title: "Generate Images",
            icon: "🎨",
            desc: "Create visuals for each scene of your story",
            path: "/generate-images", // Navigates to the standalone image generator
        },
        {
            title: "Generate BGM",
            icon: "🎵",
            desc: "Add background music to your story",
            path: "/generate-bgm", // Navigates to the standalone music generator
        },
    ];

    return (
        <div className="create-container">
            <h1 className="create-title">
                🚀 Create Your Story
            </h1>

            <div className="create-grid">
                {/* Loop through the 'cards' array to render each option */}
                {cards.map((card, index) => (
                    <motion.div
                        key={index}
                        className="create-card"
                        // Animation: slight zoom in when hovered
                        whileHover={{ scale: 1.05 }}
                        // Animation: slight shrink when clicked
                        whileTap={{ scale: 0.95 }}
                        // Navigate to the respective path when clicked
                        onClick={() => navigate(card.path)}
                    >
                        <div className="create-icon">
                            {card.icon}
                        </div>

                        <h2>{card.title}</h2>

                        <p>{card.desc}</p>

                        <button className="create-btn">
                            Start →
                        </button>
                    </motion.div>
                ))}
            </div>
        </div>
    );
}

/*
 * =====================================================================
 * SUMMARY OF CreateStory.jsx
 * =====================================================================
 * Purpose: Acts as a sub-menu for content generation, allowing users to 
 *          choose what type of AI content they want to create today.
 * 
 * Main Functionality: 
 * 1. Displays three clear, animated cards for Script, Image, and BGM generation.
 * 2. Uses `framer-motion` for engaging hover and click micro-animations.
 * 3. Routes the user to the specific generation tool based on their selection.
 * 
 * Connection: This is a routing hub branching off from the Dashboard, directing 
 *             users to the core generative tools like `ScriptInput.jsx`.
 * =====================================================================
 */