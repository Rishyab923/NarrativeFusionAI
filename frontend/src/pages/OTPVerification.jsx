import { useState } from "react"; // Hook for managing state
import axios from "axios"; // Tool for API requests
import { useNavigate, useLocation } from "react-router-dom"; // Tools for routing and reading data passed from previous pages
import "./OTPVerification.css"; // CSS styling

export default function OTPVerification() {
  // State to hold the OTP typed by the user
  const [otp, setOtp] = useState("");
  // State to show loading status for the verification process
  const [loading, setLoading] = useState(false);
  // State to show loading status specifically for the "Resend" button
  const [resending, setResending] = useState(false);

  const nav = useNavigate();
  const location = useLocation();
  // Extract the email passed via navigation state (from Signup or Login page). Fallback to empty string.
  const email = location.state?.email || "";

  // Security check: If someone tries to access this URL directly without an email, kick them to login
  if (!email) {
    nav("/login");
  }

  // Function called when user clicks "Verify OTP"
  const handleVerify = async () => {
    // Basic frontend validation: make sure it's exactly 6 characters
    if (!otp || otp.length !== 6) {
      alert("Please enter a valid 6-digit OTP.");
      return;
    }

    try {
      setLoading(true);
      // Send the email and typed OTP to the backend to check if it matches
      const res = await axios.post("http://localhost:8080/api/auth/verify-otp", {
        email: email,
        otp: otp
      });
      // If successful, show the backend's success message
      alert(res.data.message || "Email verified successfully! You can now log in.");
      // Redirect to login page so they can actually sign in now
      nav("/login");
    } catch (error) {
      console.error(error);
      // Show backend error message (e.g., "Invalid or expired OTP")
      alert(error.response?.data?.message || "OTP verification failed.");
    } finally {
      setLoading(false);
    }
  };

  // Function called when user clicks "Resend OTP"
  const handleResend = async () => {
    try {
      setResending(true);
      // Ask the backend to generate and email a new OTP
      const res = await axios.post("http://localhost:8080/api/auth/resend-otp", {
        email: email
      });
      alert(res.data.message || "A new OTP has been sent to your email.");
    } catch (error) {
      console.error(error);
      alert(error.response?.data?.message || "Failed to resend OTP.");
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="otp-container">
      <div className="otp-glass">

        <h1 className="otp-title">Story AI</h1>
        <h2 className="otp-subtitle">Email Verification</h2>
        {/* Shows the user which email address the code was sent to */}
        <p className="otp-desc">An OTP has been sent to <strong>{email}</strong>.</p>

        {/* OTP Input Field */}
        <input
          className="otp-input"
          placeholder="6-Digit OTP"
          maxLength={6} // Prevent typing more than 6 characters
          value={otp}
          onChange={(e) => setOtp(e.target.value)} // Update state as they type
        />

        {/* Verify Button */}
        <button
          className="otp-btn"
          onClick={handleVerify}
          // Disable if either verify or resend is currently processing
          disabled={loading || resending}
        >
          {loading ? "Verifying..." : "Verify OTP"}
        </button>

        {/* Resend Button */}
        <button
          className="otp-btn-resend"
          onClick={handleResend}
          disabled={loading || resending}
        >
          {resending ? "Sending..." : "Resend OTP"}
        </button>

      </div>
    </div>
  );
}

/*
 * =====================================================================
 * SUMMARY OF OTPVerification.jsx
 * =====================================================================
 * Purpose: Handles the UI for verifying a user's email address using a 
 *          6-digit One Time Password (OTP).
 * 
 * Main Functionality: 
 * 1. Reads the user's email passed via React Router state (so they don't have to retype it).
 * 2. Provides an input for the 6-digit code and a button to submit it to the backend.
 * 3. Provides a secondary button to request a fresh OTP if the old one expired.
 * 4. On success, redirects the user to the Login page.
 * 
 * Connection: Acts as the middle step between Signup and full platform access, 
 *             connecting directly to the backend `OtpService`.
 * =====================================================================
 */
