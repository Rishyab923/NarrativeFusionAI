import pickle # Used to load the pre-computed database of music descriptions and links
import numpy as np # Used to find the "closest" match mathematically
import subprocess # Used to run command-line tools like yt-dlp and ffmpeg
import os # Used to interact with the file system (creating folders, checking if files exist)
from sentence_transformers import SentenceTransformer # AI model that converts text into mathematical vectors
from sklearn.metrics.pairwise import cosine_similarity # Math function to compare how similar two vectors are

model = SentenceTransformer("all-MiniLM-L6-v2") # Loads a small, fast AI model that understands English sentences

# Load vector store containing pre-embedded music descriptions and their corresponding YouTube links
with open("vector_store.pkl", "rb") as f:
    data = pickle.load(f)

texts = data["texts"] # Array of text descriptions (e.g., "Epic orchestral battle music")
links = data["links"] # Array of corresponding YouTube URLs
embeddings = data["embeddings"] # Array of mathematical vectors representing the texts

# Extract YouTube ID from a URL (e.g., takes "v=XYZ" and returns "XYZ")
def get_video_id(url):
    return url.split("v=")[-1]

# Downloads audio from YouTube and converts it to a standard .wav format
def download_wav(youtube_url, output_path):
    # Unique temp file to avoid concurrency conflicts if multiple requests run in parallel
    temp_mp3 = f"temp_{os.path.basename(output_path)}.mp3"

    try:
        # Step 1: Download the audio as an MP3 using the open-source yt-dlp tool
        subprocess.run([
            "yt-dlp",
            "-x",
            "--audio-format", "mp3",
            "-o", temp_mp3,
            youtube_url
        ], check=True)

        # Step 2: Convert the MP3 to a standard 22kHz mono WAV file using ffmpeg
        subprocess.run([
            "ffmpeg",
            "-y", # Overwrite if exists
            "-i", temp_mp3, # Input file
            "-ar", "22050", # Audio sample rate
            "-ac", "1", # Audio channels (Mono)
            output_path # Final output destination
        ], check=True)
    finally:
        # Step 3: Clean up the temporary MP3 file to save disk space
        if os.path.exists(temp_mp3):
            try:
                os.remove(temp_mp3)
            except Exception as e:
                print(f"Error cleaning up temp file {temp_mp3}: {e}")
        

# Main function: takes a user's text prompt, finds the best matching music, and ensures it's downloaded
def search_and_generate_wav(query):
    # Convert the user's search text into a mathematical vector
    query_embedding = model.encode([query])

    # Compare the user's vector against all known music vectors in the database
    similarities = cosine_similarity(query_embedding, embeddings)
    
    # Sort indices by similarity score in descending order
    sorted_indices = np.argsort(similarities[0])[::-1]

    os.makedirs("generated_audio", exist_ok=True) # Ensure the output directory exists

    # Try downloading the top 5 candidates
    max_download_attempts = 5
    attempts = 0

    for idx in sorted_indices:
        youtube_link = links[idx]
        text = texts[idx]
        score = float(similarities[0][idx])
        wav_filename = f"output_{idx}.wav"
        wav_path = os.path.join("generated_audio", wav_filename)

        # 1. If it's already cached, return it immediately
        if os.path.exists(wav_path):
            print(f"Using cached audio for index {idx} with score {score}")
            return {
                "text": text,
                "wav_path": wav_path,
                "score": score
            }

        # 2. If not cached, attempt download if we haven't hit the attempt limit
        if attempts < max_download_attempts:
            attempts += 1
            print(f"Attempting to download match {attempts}/{max_download_attempts} at index {idx} (Score: {score})")
            try:
                download_wav(youtube_link, wav_path)
                print(f"Successfully downloaded and processed audio for index {idx}")
                return {
                    "text": text,
                    "wav_path": wav_path,
                    "score": score
                }
            except Exception as e:
                print(f"Failed to download/process {youtube_link} (index {idx}): {e}")
                continue

    # 3. Fallback: If all top download attempts failed, look for ANY already cached file that is the closest match
    print("All top download attempts failed. Searching for the highest-scoring cached file...")
    for idx in sorted_indices:
        wav_filename = f"output_{idx}.wav"
        wav_path = os.path.join("generated_audio", wav_filename)
        if os.path.exists(wav_path):
            print(f"Fallback: Found cached audio for index {idx} with score {float(similarities[0][idx])}")
            return {
                "text": texts[idx],
                "wav_path": wav_path,
                "score": float(similarities[0][idx])
            }

    # 4. Ultimate Fallback: Generate a silent WAV file if absolutely no download or cache succeeded
    fallback_filename = "fallback_silence.wav"
    fallback_path = os.path.join("generated_audio", fallback_filename)
    if not os.path.exists(fallback_path):
        print("Generating a silent WAV file as ultimate fallback...")
        try:
            import wave
            import struct
            duration_sec = 5
            sample_rate = 22050
            with wave.open(fallback_path, 'w') as wav_file:
                wav_file.setparams((1, 2, sample_rate, 0, 'NONE', 'not compressed'))
                num_samples = int(duration_sec * sample_rate)
                silence_data = struct.pack('<' + 'h' * num_samples, *([0] * num_samples))
                wav_file.writeframes(silence_data)
        except Exception as e:
            print(f"Failed to generate fallback silence: {e}")

    return {
        "text": "Silence (Fallback)",
        "wav_path": fallback_path,
        "score": 0.0
    }

"""
=====================================================================
SUMMARY OF rag_engine.py (BGM Engine)
=====================================================================
Purpose: Implements a Retrieval-Augmented Generation (RAG) approach to 
         source background music. Instead of generating audio from scratch, 
         it finds the most semantically relevant royalty-free track from a 
         curated YouTube dataset.

Main Functionality:
1. Embeds the user's text query using `all-MiniLM-L6-v2`.
2. Performs Cosine Similarity against a pre-computed `.pkl` vector database.
3. Uses `yt-dlp` to pull the highest-matching audio track from YouTube.
4. Uses `ffmpeg` to standardize the audio into a highly compatible `.wav` format.
5. Caches the downloaded audio so future identical matches load instantly.

Connection: Actively used by `rag_api.py` to fulfill music generation requests.
=====================================================================
"""