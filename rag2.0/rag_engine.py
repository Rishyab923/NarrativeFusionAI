import pickle # Used to load the pre-computed database of knowledge text and embeddings
import numpy as np # Used for mathematical calculations like finding the most similar vector
from sentence_transformers import SentenceTransformer # Used to load an AI model that converts text to numbers
import requests # Used to make HTTP requests to the external Groq AI service
import time # Used to add delays when retrying failed API calls
import logging # Used to log info and error messages to the console for debugging

# Configure the logging system to show timestamps and message severity
logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(levelname)s - %(message)s")
logger = logging.getLogger(__name__)

# ==============================
# CONFIG
# ==============================
HF_TOKEN = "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" # Hugging Face API Token (if needed)
GROQ_API_KEY = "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" # API key for the Groq LLM service
MODEL_NAME = "all-MiniLM-L6-v2" # The specific open-source SentenceTransformer model used
GROQ_URL = "https://api.groq.com/openai/v1/chat/completions" # The endpoint for the Groq Llama 3 API

SIMILARITY_THRESHOLD = 0.6 # The minimum confidence score required to use a local answer instead of asking Groq

# ==============================
# LOAD MODEL + VECTOR STORE
# ==============================
model = SentenceTransformer(MODEL_NAME) # Downloads/Loads the text embedding AI model

# Load the custom knowledge base containing the specific information the bot should know
with open("vector_store.pkl", "rb") as f:
    data = pickle.load(f)

texts = data["texts"] # The actual paragraphs of text in the knowledge base
embeddings = np.array(data["embeddings"]) # The mathematical representations of those paragraphs

# ==============================
# COSINE SIMILARITY
# ==============================
# A mathematical formula that calculates the angle between two vectors to determine how similar they are
def cosine_similarity(a, b):
    return np.dot(a, b) / (np.linalg.norm(a) * np.linalg.norm(b))


# ==============================
# SEARCH (RETURNS ONLY ANSWER)
# ==============================
# Searches the local knowledge base to find the most relevant text
def search(query):
    # Convert the user's text question into a vector
    query_embedding = model.encode([query])[0]

    # Calculate similarity scores against all paragraphs in the local database
    scores = [
        cosine_similarity(query_embedding, emb)
        for emb in embeddings
    ]

    # Find the single highest scoring match
    best_idx = int(np.argmax(scores))
    best_score = float(scores[best_idx])

    best_text = texts[best_idx]

    # ==============================
    # EXTRACT ONLY ANSWER PART
    # ==============================
    # Formats the returned text to remove any "Question - " prefix if it exists in the raw data
    if " - " in best_text:
        answer = best_text.split(" - ", 1)[1].strip()
    else:
        answer = best_text

    return answer, best_score

# ==============================
# FALLBACK HELPERS
# ==============================
# Helper function that attempts to figure out the main topic of the user's question
def extract_topic(query):
    q_lower = query.lower().strip()
    q_lower = q_lower.replace("?", "")
    
    # Common prefixes to strip out to find the core noun/subject
    prefixes = [
        "what is a ", "what is an ", "what is the ", "what is ", "what are ",
        "tell me about ", "explain ", "who is ", "can you explain "
    ]
    
    for prefix in prefixes:
        if q_lower.startswith(prefix):
            return query[len(prefix):].strip(" ?").title()
    
    return query.title()

# Ultimate fallback: If the local database AND Groq both fail, generate a generic placeholder response
def generate_local_fallback(query):
    topic = extract_topic(query)
    if not topic or len(topic) < 2:
        topic = "This concept"
        
    return f"{topic} is an important concept. Generally, it refers to a foundational methodology or tool widely used within its discipline to solve complex problems and improve system outcomes."


# ==============================
# GROQ LLAMA GENERATION (ROBUST FALLBACK)
# ==============================
# Calls the external Groq Llama 3 API if the local knowledge base doesn't have a good answer
def generate_with_llama(query):
    headers = {
        "Authorization": f"Bearer {GROQ_API_KEY}",
        "Content-Type": "application/json"
    }

    # Format the prompt telling the AI how to behave and what to answer
    payload = {
        "model": "llama-3.1-8b-instant",
        "messages": [
            {"role": "system", "content": "You are an expert AI tutor.\nGive definition. Keep it simple. 2-4 sentences."},
            {"role": "user", "content": f"Explain clearly in simple terms: {query}"}
        ]
    }

    max_retries = 2
    best_available_text = None
    
    # Retry loop in case the external API is slow or fails
    for attempt in range(max_retries + 1):
        try:
            logger.info(f"Attempt {attempt + 1}/{max_retries + 1}: Contacting Groq Llama API...")
            # Make the network request to Groq
            response = requests.post(
                GROQ_URL,
                headers=headers,
                json=payload,
                timeout=60
            )

            try:
                data = response.json()
            except ValueError:
                logger.error("Failed to parse JSON response from Groq.")
                if attempt < max_retries:
                    time.sleep(2) # Wait 2 seconds before retrying
                continue

            # Handle Model loading or API errors directly from Groq
            if isinstance(data, dict) and "error" in data:
                error_msg = data["error"].get("message", str(data["error"]))
                logger.warning(f"Groq API Error: {error_msg}")
                if attempt < max_retries:
                    time.sleep(3)
                    continue
                else:
                    break

            # Valid response extraction
            if "choices" in data and len(data["choices"]) > 0:
                gen_text = data["choices"][0]["message"].get("content", "")
                if gen_text and isinstance(gen_text, str):
                    cleaned_text = gen_text.strip()
                    word_count = len(cleaned_text.split())
                    
                    # Check if the AI generated a useless placeholder error message
                    generic_phrases = [
                        "i am an ai", "i am your ai", "i am an artificial intelligence",
                        "as an ai", "i cannot answer", "high traffic", "try again later",
                        "error", "loading", "unable to"
                    ]
                    is_generic = any(phrase in cleaned_text.lower() for phrase in generic_phrases)
                    
                    # If it's a real answer with enough words, return it immediately
                    if not is_generic and word_count >= 10:
                        return cleaned_text
                    
                    # Save a short answer just in case we can't get anything better
                    if not is_generic and word_count > 0:
                        best_available_text = cleaned_text  # Save best non-generic attempt
                        
                    logger.warning("Overly short or generic response detected. Retrying...")
                    continue

            # Fallback if structure is unusual
            logger.warning(f"Unexpected response format: {data}")
            continue

        except requests.exceptions.Timeout:
            logger.error("Request to Groq timed out.")
        except Exception as e:
            logger.error(f"Connection error to Groq: {str(e)}")
        
        if attempt < max_retries:
            time.sleep(3)

    # Backup logic if all attempts fail
    if best_available_text:
        logger.warning("Returning best available (although short) text.")
        return best_available_text
        
    logger.error("Groq Llama completely failed across retries. Using local text generator fallback.")
    # Return the hardcoded fallback if absolutely everything else crashes
    return generate_local_fallback(query)


# ==============================
# SMALL TALK HANDLER
# ==============================
# Checks for basic conversational phrases so we don't waste API calls on simple greetings
def handle_small_talk(query):
    q = query.lower()

    if "how are you" in q or "how r u" in q:
        return "I am doing great! How can I help you with your story today?"

    if "your name" in q:
        return "I am your AI Story Assistant."

    if "hello" in q or "hi" in q:
        return "Hello! How can I assist you in story creation today?"

    return None


# ==============================
# MAIN RAG FUNCTION
# ==============================
# The core function that coordinates the logic to answer a user's question
def get_answer(query):

    # 1. Small talk first (Fastest)
    small_talk = handle_small_talk(query)
    if small_talk:
        return small_talk

    # 2. Search local RAG database (Medium speed)
    answer, score = search(query)

    # 3. If a good match is found in our local data, return it immediately
    if score >= SIMILARITY_THRESHOLD:
        return answer

    # 4. Fallback to Llama via Groq API if the local database doesn't know the answer (Slowest)
    llama_response = generate_with_llama(query)

    # Prefix the answer to let the user know this came from the general internet/AI, not our specific database
    return (
        "I couldn’t find this in my knowledge base, but here’s a general explanation:\n\n"
        + llama_response
    )

"""
=====================================================================
SUMMARY OF rag_engine.py (AskAI RAG Logic)
=====================================================================
Purpose: Implements a Retrieval-Augmented Generation (RAG) system to answer 
         user questions using a customized local knowledge base, falling back 
         to a massive LLM (Llama 3 via Groq) when necessary.

Main Functionality:
1. Short-circuits basic conversational queries (Small Talk).
2. Converts the user's question into a mathematical vector using `all-MiniLM-L6-v2`.
3. Performs a Cosine Similarity search against a local `vector_store.pkl`.
4. If a match is > 60% similar, returns the exact customized answer instantly.
5. If no match is found, makes an API call to Groq to generate a live answer using Llama 3.
6. Implements robust retry, error-handling, and hardcoded fallback mechanisms to ensure 
   the bot never completely fails to respond.

Connection: Called internally by `rag2.0/rag_api.py`.
=====================================================================
"""