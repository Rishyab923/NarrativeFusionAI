from flask import Flask, request, jsonify # Imports Flask to build the web server and handle JSON requests/responses
from flask_cors import CORS # Imports CORS to allow the React frontend to communicate with this backend securely
from rag_engine import get_answer # Imports the custom AI engine that retrieves answers from the knowledge base

app = Flask(__name__) # Initializes the Flask application
CORS(app) # Enables Cross-Origin Resource Sharing globally for the app

# ==============================
# HEALTH CHECK
# ==============================
@app.route("/", methods=["GET"]) # Creates a simple endpoint to test if the server is running
def home():
    return jsonify({
        "message": "RAG API is running 🚀"
    })


# ==============================
# MAIN ASK API
# ==============================
@app.route("/ask", methods=["POST"]) # Creates the main endpoint that the frontend calls when asking a question
def ask():
    try:
        data = request.get_json() # Reads the incoming JSON payload

        # Validates that a question was actually provided
        if not data or "question" not in data:
            return jsonify({
                "error": "Question is required"
            }), 400

        question = data["question"].strip() # Removes accidental whitespace from the start/end of the question

        # Ensures the question isn't just empty spaces
        if not question:
            return jsonify({
                "error": "Empty question"
            }), 400

        # Passes the clean question to the RAG engine to find the answer
        answer = get_answer(question)

        # Returns the final answer back to the React frontend
        return jsonify({
            "question": question,
            "answer": answer
        })

    except Exception as e:
        # Catches any unexpected crashes and returns a clean 500 error instead of failing silently
        return jsonify({
            "error": "Internal server error",
            "details": str(e)
        }), 500


# ==============================
# RUN SERVER
# ==============================
if __name__ == "__main__":
    # Starts the server on port 5001, accessible from any IP address (0.0.0.0)
    app.run(host="0.0.0.0", port=5001, debug=True)

"""
=====================================================================
SUMMARY OF rag_api.py (AskAI Server)
=====================================================================
Purpose: A Flask-based API server that acts as the entry point for the 
         Ask AI chatbot feature.

Main Functionality:
1. Runs a web server on Port 5001.
2. Accepts HTTP POST requests containing user questions.
3. Routes the question to the `rag_engine` for processing.
4. Returns the AI-generated text response formatted as JSON.

Connection: Called directly by the `AskAI.jsx` React component. Bypasses 
            the Java backend entirely.
=====================================================================
"""
