import { useState } from "react"; // Imports hook for managing state
import axios from "axios"; // Imports tool for HTTP requests
import { useNavigate } from "react-router-dom"; // Imports tool for page routing
import "./Signup.css"; // Imports custom CSS for this page

export default function Signup() {
  // State to hold the new user's information
  const [data, setData] = useState({
    name: "",
    email: "",
    password: "",
  });

  // State to track if the signup request is currently processing
  const [loading, setLoading] = useState(false);

  // Hook to navigate to different pages
  const nav = useNavigate();

  // Function called when the user clicks "Signup"
  const handleSubmit = async () => {
    try {
      setLoading(true); // Disable the button to prevent duplicate clicks

      // Send the user's details to the backend API to create an account
      await axios.post(
        "http://localhost:8080/api/auth/signup",
        data
      );

      // If successful, notify the user
      alert("Signup Successful! Please check your email for the OTP.");
      // Redirect them to the OTP Verification page, passing their email along
      nav("/verify-otp", { state: { email: data.email } });
    } catch (error) {
      console.error(error); // Log error for debugging
      // Extract the actual error message from the backend response if available
      const errorData = error.response?.data;
      let errorMessage = "Signup failed. Try again.";
      if (errorData) {
        if (errorData.message) {
          errorMessage = errorData.message;
        } else if (typeof errorData === "object") {
          // Handle validation errors (field-level errors from GlobalExceptionHandler)
          errorMessage = Object.values(errorData).join("\n");
        }
      } else if (error.message) {
        errorMessage = "Cannot connect to server. Please make sure the backend is running.";
      }
      alert(errorMessage);
    } finally {
      // Turn off loading state regardless of outcome
      setLoading(false);
    }
  };

  return (
    <div className="signup-container">
      {/* Glass-morphism card container */}
      <div className="signup-glass">

        <h1 className="signup-title">Story AI</h1>
        <h2 className="signup-subtitle">Create Account</h2>

        {/* Name Input Field */}
        <input
          className="signup-input"
          placeholder="Full Name"
          onChange={(e) =>
            setData({ ...data, name: e.target.value })
          }
        />

        {/* Email Input Field */}
        <input
          className="signup-input"
          placeholder="Email"
          onChange={(e) =>
            setData({ ...data, email: e.target.value })
          }
        />

        {/* Password Input Field */}
        <input
          className="signup-input"
          type="password"
          placeholder="Password"
          onChange={(e) =>
            setData({ ...data, password: e.target.value })
          }
        />

        {/* Submit Button */}
        <button
          className="signup-btn"
          onClick={handleSubmit}
          disabled={loading} // Disable button while the API request is running
        >
          {loading ? "Creating Account..." : "Signup"}
        </button>

        {/* Link back to the Login page */}
        <p className="signup-footer">
          Already have an account?
          <span onClick={() => nav("/login")}>
            Login
          </span>
        </p>

      </div>
    </div>
  );
}

/*
 * =====================================================================
 * SUMMARY OF Signup.jsx
 * =====================================================================
 * Purpose: Provides the user interface for new users to register an account.
 * 
 * Main Functionality: 
 * 1. Collects Name, Email, and Password from the user.
 * 2. Sends a POST request to the backend (`/api/auth/signup`).
 * 3. On success, it automatically redirects the user to the OTP verification 
 *    screen so they can confirm their email address immediately.
 * 
 * Connection: This kicks off the user creation flow, which relies heavily 
 *             on the backend `AuthController` and `EmailService`.
 * =====================================================================
 */