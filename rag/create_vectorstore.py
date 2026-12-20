import pandas as pd # Imports pandas library for handling and analyzing data tables (like CSV files)
import numpy as np # Imports numpy for fast mathematical and numerical operations
from sentence_transformers import SentenceTransformer # Imports the AI model that converts sentences into mathematical vectors
import pickle # Imports pickle to save Python objects (like dictionaries) into binary files

# Load dataset
df = pd.read_csv(r"D:\musiccaps_text_youtube.csv") # Reads the CSV file containing music descriptions and YouTube links into a pandas DataFrame

texts = df["text"].tolist() # Extracts the 'text' column (music descriptions) and converts it into a standard Python list
youtube_links = df["youtube_link"].tolist() # Extracts the 'youtube_link' column and converts it into a standard Python list

# Load embedding model (free)
model = SentenceTransformer("all-MiniLM-L6-v2") # Downloads and loads a pre-trained, lightweight AI model for generating text embeddings

# Generate embeddings
embeddings = model.encode(texts, show_progress_bar=True) # Feeds all music descriptions into the AI model to calculate their mathematical vector representations

# Save vector store
vector_store = { # Creates a dictionary to store the texts, links, and their corresponding AI embeddings together
    "texts": texts, # Stores the list of text descriptions
    "links": youtube_links, # Stores the list of YouTube URLs
    "embeddings": embeddings # Stores the calculated mathematical vectors
}

with open("vector_store.pkl", "wb") as f: # Opens a new binary file named 'vector_store.pkl' in write-binary ('wb') mode
    pickle.dump(vector_store, f) # Saves the dictionary into the binary file so it can be loaded quickly later by the rag_engine

print("✅ Vector store created successfully!") # Prints a success message to the console when the script finishes running

"""
=====================================================================
SUMMARY OF create_vectorstore.py (RAG 1.0 - Audio)
=====================================================================
Purpose: A one-time utility script used to process a dataset of music 
         descriptions and their corresponding YouTube links, preparing 
         them for AI similarity searches.

Main Functionality:
1. Loads a raw CSV dataset (`musiccaps_text_youtube.csv`) using Pandas.
2. Uses the `all-MiniLM-L6-v2` SentenceTransformer to convert every 
   text description into a mathematical vector (embedding).
3. Packages the texts, links, and embeddings into a single Python dictionary.
4. Serializes (saves) this dictionary as a `vector_store.pkl` binary file.

Connection: This script is run independently offline. The resulting 
            `vector_store.pkl` file is then loaded by `rag/rag_engine.py` 
            to perform fast background music searches during runtime.
=====================================================================
"""