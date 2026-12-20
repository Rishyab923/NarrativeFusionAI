import { useState } from "react"; // Imports hook for managing component state
import axios from "axios"; // Imports library for making HTTP requests to the backend
import { useNavigate } from "react-router-dom"; // Imports hook for navigating to different pages
import "./Login.css"; // Imports the CSS styles for this specific page

export default function Login() {
  // State to hold the user's input (email and password)
  const [data, setData] = useState({
    email: "",
    password: "",
  });

  // State to track if a request is currently happening (to disable the button and show "Logging in...")
  const [loading, setLoading] = useState(false);

  // Hook used to redirect the user after login
  const nav = useNavigate();

  // Function triggered when the user clicks the "Login" button
  const handleSubmit = async () => {
    try {
      setLoading(true); // Start the loading spinner/state

      // Send a POST request to the backend API with the email and password
      const res = await axios.post(
        "http://localhost:8080/api/auth/login",
        data
      );

      // If the backend responds with a JWT token (successful login)
      if (res.data.token) {
        // Save the secure token in the browser's Local Storage so they stay logged in
        localStorage.setItem("token", res.data.token);
        // Save basic user details (like name and email) for the UI to use
        localStorage.setItem("user", JSON.stringify(res.data.user));
        // Redirect the user to the main Dashboard
        nav("/dashboard");
      } else {
        alert(res.data); // Show any generic success/error messages
      }
    } catch (error) {
      console.error(error); // Log the error to the browser console for debugging
      
      // If the backend sends a 403 Forbidden OR specifically says "verify your email"
      if (error.response?.status === 403 || error.response?.data?.message?.includes("verify your email")) {
        alert("Please verify your email first.");
        // Redirect them to the OTP page and pass their email along so they don't have to retype it
        nav("/verify-otp", { state: { email: data.email } });
      } else {
        // Show any other error message (like "Invalid credentials" or "Too many attempts")
        alert(error.response?.data?.message || "Login failed. Please try again.");
      }
    } finally {
      // Regardless of success or failure, turn off the loading state
      setLoading(false);
    }
  };

  // The visual UI rendered on the screen
  return (
    <div className="login-container">
      {/* A translucent "glass-morphism" card holding the form */}
      <div className="login-glass">

        <h1 className="login-title">Story AI</h1>
        <h2 className="login-subtitle">Welcome Back</h2>

        {/* Email Input Field */}
        <input
          className="login-input"
          placeholder="Email"
          // When they type, update ONLY the 'email' part of the state object
          onChange={(e) =>
            setData({ ...data, email: e.target.value })
          }
        />

        {/* Password Input Field (type="password" hides the characters) */}
        <input
          className="login-input"
          type="password"
          placeholder="Password"
          // When they type, update ONLY the 'password' part of the state object
          onChange={(e) =>
            setData({ ...data, password: e.target.value })
          }
        />

        {/* Submit Button */}
        <button
          className="login-btn"
          onClick={handleSubmit} // Call the login function when clicked
          disabled={loading} // Prevent multiple clicks by disabling it while loading
        >
          {/* Change button text dynamically based on the loading state */}
          {loading ? "Logging in..." : "Login"}
        </button>

        {/* Link to navigate to the Signup page if they don't have an account */}
        <p className="login-footer">
          Don't have an account?
          <span onClick={() => nav("/signup")}>
            Sign up
          </span>
        </p>

      </div>
    </div>
  );
}

/*
 * =====================================================================
 * SUMMARY OF Login.jsx
 * =====================================================================
 * Purpose: Provides the user interface and logic for returning users to 
 *          access their accounts.
 * 
 * Main Functionality: 
 * 1. Collects email and password via controlled input fields.
 * 2. Communicates with the Spring Boot backend (`/api/auth/login`).
 * 3. Handles successful logins by storing the JWT token in `localStorage`.
 * 4. Handles specific error cases (e.g., redirecting unverified users to 
 *    the OTP page, or showing brute-force warnings).
 * 
 * Connection: This is the gateway into the main application. It bridges 
 *             the unauthenticated area to the secure Dashboard.
 * =====================================================================
 */