from fastapi import FastAPI # Fast, modern Python web framework for building APIs
from fastapi.responses import FileResponse # Utility to send actual files (like .wav) back to the user
from fastapi.middleware.cors import CORSMiddleware # Allows the React frontend to communicate with this API safely
from rag_engine import search_and_generate_wav # Imports the custom logic that finds and downloads the music

app = FastAPI() # Initializes the FastAPI server

# Configures Cross-Origin Resource Sharing (CORS) to allow requests from any origin (e.g., localhost:3000)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/generate-wav") # Creates a GET endpoint that listens for music generation requests
def generate_wav(query: str):
    # Calls the RAG engine to find the best music match and download it locally
    result = search_and_generate_wav(query)

    # Returns the downloaded .wav audio file directly to the frontend's <audio> player
    return FileResponse(
        result["wav_path"],
        media_type="audio/wav",
        filename="music.wav"
    )

"""
=====================================================================
SUMMARY OF rag_api.py (BGM Microservice)
=====================================================================
Purpose: A lightweight, specialized API server built with FastAPI that handles 
         all Background Music (BGM) requests for the platform.

Main Functionality:
1. Exposes a single `/generate-wav` endpoint.
2. Accepts a text prompt (e.g., "Sad piano music").
3. Calls the underlying RAG engine to retrieve the audio.
4. Streams the resulting binary audio file directly to the frontend.

Connection: Runs on Port 8001. Called directly from the React frontend 
            (`GenerateBgm.jsx` and `ScriptInput.jsx`), bypassing the Java backend.
=====================================================================
"""