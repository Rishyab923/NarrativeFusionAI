import pickle # Imports pickle to serialize and save Python data structures into a binary file
from sentence_transformers import SentenceTransformer # Imports the AI model responsible for converting text into vector embeddings

model = SentenceTransformer("all-MiniLM-L6-v2") # Loads the lightweight, pre-trained AI model for text embedding

def load_knowledge(file_path): # Defines a function that reads text data from a file
    with open(file_path, "r", encoding="utf-8") as f: # Opens the specified file in read mode with UTF-8 encoding
        lines = f.readlines() # Reads all lines from the file into a list
    return [line.strip() for line in lines if line.strip()] # Returns a new list containing only non-empty lines, with extra spaces removed

def create_vector_store(): # Defines the main function that coordinates the vector store creation
    knowledge = load_knowledge("knowledge.txt") # Calls the helper function to load facts from 'knowledge.txt'
    embeddings = model.encode(knowledge) # Uses the AI model to calculate mathematical vectors for every fact in the knowledge list

    data = { # Creates a dictionary to bundle the raw text and their calculated vectors together
        "texts": knowledge, # Stores the list of raw text facts
        "embeddings": embeddings # Stores the mathematical vector representations
    }

    with open("vector_store.pkl", "wb") as f: # Opens a binary file named 'vector_store.pkl' in write-binary ('wb') mode
        pickle.dump(data, f) # Saves the bundled dictionary into the file for quick access later

    print("✅ Vector store created successfully!") # Prints a success message to the terminal indicating completion

if __name__ == "__main__": # Checks if this script is being run directly (not imported by another file)
    create_vector_store() # Executes the main function to start building the vector database

"""
=====================================================================
SUMMARY OF create_vectorStore.py (RAG 2.0 - Text/Chat)
=====================================================================
Purpose: An offline utility script designed to process a custom text document 
         (`knowledge.txt`) into a searchable vector database for the AskAI chatbot.

Main Functionality:
1. Reads raw facts and knowledge line-by-line from a local `knowledge.txt` file.
2. Uses the `all-MiniLM-L6-v2` SentenceTransformer to generate a dense 
   mathematical vector (embedding) for each line.
3. Groups the original text lines and their embeddings into a dictionary.
4. Saves this data structure as a `vector_store.pkl` file.

Connection: Run manually by the developer whenever `knowledge.txt` is updated. 
            The output `vector_store.pkl` is actively used by `rag2.0/rag_engine.py` 
            to answer user questions quickly without calling external APIs.
=====================================================================
"""