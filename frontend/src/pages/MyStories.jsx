import { useState, useEffect, useRef } from "react" // Imports React hooks
import { motion } from "framer-motion" // Imports animation library
import { saveAs } from "file-saver" // Tool to trigger file downloads in the browser
import { Document, Packer, Paragraph } from "docx" // Tools to generate .docx files directly in JS
import "./MyStories.css" // CSS styles

export default function MyStories() {

    // State to hold the list of stories fetched from the database
    const [stories, setStories] = useState([])
    // State to show a loading message while fetching data
    const [loading, setLoading] = useState(true)

    // Runs once when the page loads to fetch the user's stories
    useEffect(() => {
        fetchStories()
    }, [])

    // Function to fetch stories from the backend API
    const fetchStories = async () => {
        try {
            // Get the user's secure token
            const token = localStorage.getItem("token")
            
            // Make a GET request to the stories API
            const res = await fetch("http://localhost:8080/api/stories", {
                headers: {
                    // Send the token so the backend knows *which* user is asking
                    "Authorization": token ? `Bearer ${token}` : ""
                }
            })
            // Convert response to JSON and update state
            const data = await res.json()
            setStories(data)
        } catch (e) {
            console.error("Failed to fetch stories", e)
        }
        // Stop the loading animation
        setLoading(false)
    }

    // Base URL for fetching images/audio from the backend server
    const API_URL = "http://localhost:8080"

    // Function to delete a story
    const handleDelete = async (id) => {
        // Double check with the user before deleting
        if (!window.confirm("Are you sure you want to delete this creation?")) return;
        
        try {
            const token = localStorage.getItem("token")
            // Send a DELETE request to the API
            const res = await fetch(`${API_URL}/api/stories/${id}`, {
                method: "DELETE",
                headers: {
                    "Authorization": token ? `Bearer ${token}` : ""
                }
            });
            
            if (res.ok) {
                // Remove the deleted story from the screen without refreshing the page
                setStories(stories.filter(story => story.id !== id));
            } else {
                alert("Failed to delete creation.");
            }
        } catch (e) {
            console.error("Error deleting:", e);
            alert("Error deleting creation.");
        }
    }

    // ==========================================
    // INNER COMPONENT: AI NARRATION PLAYER
    // ==========================================
    // This is a custom sub-component specifically for reading text out loud.
    const NarrationPlayer = ({ text, language }) => {
        // States to track playback and chunking (breaking long text into smaller pieces)
        const [isPlaying, setIsPlaying] = useState(false);
        const [cloudChunks, setCloudChunks] = useState([]);
        const [currentChunkIdx, setCurrentChunkIdx] = useState(0);
        const audioRef = useRef(null); // Reference to an invisible HTML <audio> element

        // Function to guess the language code based on character sets (Unicode)
        const detectLanguageCode = (inputText) => {
            if (/[\u0C80-\u0CFF]/.test(inputText)) return "kn-IN"; // Kannada
            if (/[\u0900-\u097F]/.test(inputText)) return "hi-IN"; // Hindi
            if (/[\u0B80-\u0BFF]/.test(inputText)) return "ta-IN"; // Tamil
            if (/[\u0C00-\u0C7F]/.test(inputText)) return "te-IN"; // Telugu
            if (/[\u0D00-\u0D7F]/.test(inputText)) return "ml-IN"; // Malayalam

            // Fallback: use the string language name if provided
            switch(language?.toLowerCase()) {
                case "hindi": return "hi-IN";
                case "kannada": return "kn-IN";
                case "tamil": return "ta-IN";
                case "telugu": return "te-IN";
                case "malayalam": return "ml-IN";
                case "spanish": return "es-ES";
                case "french": return "fr-FR";
                case "german": return "de-DE";
                case "japanese": return "ja-JP";
                case "chinese": return "zh-CN";
                default: return "en-US";
            }
        }

        // Main function triggered when "Play" is clicked
        const playNarration = () => {
            if (!text) return;
            
            const targetLang = detectLanguageCode(text);
            
            // OPTION 1: If it's English, use the browser's built-in, offline Text-to-Speech (fastest)
            if (targetLang === 'en-US') {
                window.speechSynthesis.cancel(); // Stop anything currently playing
                // Split text into sentences
                const sentences = text.match(/[^.!?।]+[.!?।]+/g) || [text];
                let currentSentence = 0;
                
                // Recursive function to speak one sentence after another
                const speakNext = () => {
                    if(currentSentence >= sentences.length || !window.isNativeNarrating) {
                        setIsPlaying(false);
                        return;
                    }
                    const utterance = new SpeechSynthesisUtterance(sentences[currentSentence]);
                    utterance.lang = "en-US";
                    utterance.onend = () => { currentSentence++; speakNext(); };
                    utterance.onerror = () => setIsPlaying(false);
                    window.speechSynthesis.speak(utterance); // Actually speak!
                }
                
                window.isNativeNarrating = true;
                setIsPlaying(true);
                speakNext();
                return;
            }

            // OPTION 2: For Regional Languages (Kannada, Hindi), use Google Translate's hidden TTS API
            // Note: Google's API only accepts ~200 characters at a time, so we must chunk the text.
            const chunks = [];
            const words = text.split(/[ \n]+/); // Split into words
            let currentLine = "";
            
            for(let w of words) {
               if(currentLine.length + w.length > 150) {
                   chunks.push(currentLine.trim());
                   currentLine = w + " ";
               } else {
                   currentLine += w + " ";
               }
            }
            if(currentLine.trim()) chunks.push(currentLine.trim());

            window.isNativeNarrating = false;
            window.speechSynthesis.cancel();
            
            // Set the chunks in state, which triggers the useEffect below to start playing
            setCloudChunks(chunks);
            setCurrentChunkIdx(0);
            setIsPlaying(true);
        }

        // This useEffect watches the `currentChunkIdx`. Every time it changes, it fetches the next audio clip.
        useEffect(() => {
            if (isPlaying && cloudChunks.length > 0 && audioRef.current) {
                if (currentChunkIdx < cloudChunks.length) {
                    const baseLang = detectLanguageCode(text).split('-')[0]; // e.g., "kn" for Kannada
                    const chunkText = cloudChunks[currentChunkIdx];
                    
                    // Hit Google's unofficial TTS endpoint
                    const url = `https://translate.googleapis.com/translate_tts?client=gtx&ie=UTF-8&tl=${baseLang}&q=${encodeURIComponent(chunkText)}`;
                    audioRef.current.src = url; // Set audio source
                    
                    audioRef.current.play().catch(e => {
                        console.error("Audio playback error:", e);
                        // If it fails (e.g., rate limit), skip to the next chunk safely
                        setTimeout(() => setCurrentChunkIdx(prev => prev + 1), 500);
                    });
                } else {
                    // Out of chunks, we are done!
                    setIsPlaying(false);
                }
            }
        }, [isPlaying, currentChunkIdx, cloudChunks, text]);

        // Function to force-stop narration
        const stopNarration = () => {
            setIsPlaying(false);
            window.isNativeNarrating = false;
            window.speechSynthesis.cancel(); // Stop browser TTS
            if (audioRef.current) {
                audioRef.current.pause(); // Stop Google TTS
                audioRef.current.currentTime = 0;
            }
        }

        return (
            <div className="narrate-controls">
                {/* Invisible HTML5 Audio player used to play Google TTS clips */}
                <audio 
                    ref={audioRef} 
                    onEnded={() => setCurrentChunkIdx(prev => prev + 1)} // When one chunk ends, load the next
                    onError={() => {
                        console.warn("Chunk error! Skipping...");
                        setCurrentChunkIdx(prev => prev + 1);
                    }} 
                    style={{display: 'none'}} 
                />
                
                {/* Play Button */}
                <button
                    className="narrate-btn"
                    onClick={playNarration}
                    disabled={isPlaying}
                >
                    {isPlaying ? "🔊 Playing..." : "▶️ Play Narration"}
                </button>
                
                {/* Stop Button */}
                <button
                    className={`narrate-btn stop ${!isPlaying ? 'disabled' : ''}`}
                    onClick={stopNarration}
                    disabled={!isPlaying}
                >
                    ⏹️ Stop
                </button>
            </div>
        );
    }

    // Function to generate and download a MS Word (.docx) file entirely in the browser
    const downloadWord = async (item) => {
        if (!item.scriptText) {
            alert("No text available to generate Word document.");
            return;
        }
        
        const children = [];
        // Add a Header
        children.push(new Paragraph({ text: `Story: ${item.title || "Untitled"}`, heading: "Heading1" }));
        
        // Add each line as a separate paragraph
        const lines = item.scriptText.split("\n");
        lines.forEach(line => {
            if (line.trim()) {
                children.push(new Paragraph({ text: line.trim() }));
            }
        });
        
        // Create the document, pack it into a blob, and trigger the download
        const doc = new Document({ sections: [{ children }] });
        const blob = await Packer.toBlob(doc);
        saveAs(blob, `${item.title || "Script"}.docx`);
    }

    return (
        <div className="my-stories-container">
            <h1 className="page-title">📚 My Library</h1>

            {/* Show loading state, empty state, or the grid of stories */}
            {loading ? (
                <div className="loading">Loading your creations...</div>
            ) : stories.length === 0 ? (
                <div className="empty-state">You haven't saved any stories, images, or BGM yet!</div>
            ) : (
                <div className="stories-grid">
                    {/* Loop through each saved item and render a card */}
                    {stories.map(item => (
                        <motion.div
                            key={item.id}
                            className="story-card glass"
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                        >
                            <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                <div>
                                    {/* Display Title and Type Badge */}
                                    <h3>{item.title || "Untitled"}</h3>
                                    <span className={`badge ${item.type}`}>
                                        {item.type === "full_story" ? "📝 Script" :
                                            item.type === "standalone_image" ? "🖼️ Image" : "🎵 BGM"}
                                    </span>
                                </div>
                                {/* Delete Button */}
                                <button 
                                    className="delete-card-btn" 
                                    onClick={() => handleDelete(item.id)}
                                    title="Delete from My Stories"
                                    style={{ background: 'transparent', border: 'none', cursor: 'pointer', fontSize: '1.2rem', padding: '5px', transition: 'transform 0.2s' }}
                                    onMouseOver={(e) => e.currentTarget.style.transform = 'scale(1.2)'}
                                    onMouseOut={(e) => e.currentTarget.style.transform = 'scale(1)'}
                                >
                                    🗑️
                                </button>
                            </div>

                            {/* Format the date */}
                            <p className="date-text">
                                {new Date(item.createdAt).toLocaleDateString()}
                            </p>

                            <div className="card-content">

                                {/* Section for Scripts (PDF/DOCX Downloads & Narration) */}
                                {(item.scriptPath || item.scriptText) && item.type === "full_story" && (
                                    <div className="script-section">
                                        <div style={{ display: 'flex', gap: '10px', marginBottom: '15px' }}>
                                            {/* Link to original PDF if it exists */}
                                            {item.scriptPath && (
                                                <a className="download-btn" href={`${API_URL}${item.scriptPath}`} target="_blank" rel="noreferrer" style={{ flex: 1 }}>
                                                    📄 Download PDF
                                                </a>
                                            )}
                                            {/* Generate Word Doc Button */}
                                            {item.scriptText && (
                                                <button className="download-btn" onClick={() => downloadWord(item)} style={{ flex: 1, background: 'linear-gradient(45deg, #3b82f6, #2563eb)', cursor: 'pointer', border: 'none' }}>
                                                    📝 Download Word
                                                </button>
                                            )}
                                        </div>
                                        {/* Audio Player Component */}
                                        {item.scriptText && (
                                            <NarrationPlayer text={item.scriptText} language={item.language} />
                                        )}
                                    </div>
                                )}

                                {/* Section for Saved Images */}
                                {item.imagePaths && item.imagePaths.length > 0 && (
                                    <div className="image-preview">
                                        {item.imagePaths.map((imgPath, idx) => (
                                            <div key={idx} className="img-wrapper">
                                                {/* Display image fetched from backend */}
                                                <img src={`${API_URL}${imgPath}`} alt="Generated visual" />
                                                <a className="download-overlay" href={`${API_URL}${imgPath}`} download target="_blank" rel="noreferrer">
                                                    Download
                                                </a>
                                            </div>
                                        ))}
                                    </div>
                                )}

                                {/* Section for Saved Audio/BGM */}
                                {item.bgmPath && (
                                    <div className="audio-player">
                                        {/* Standard HTML5 Audio player pointing to backend file */}
                                        <audio controls src={`${API_URL}${item.bgmPath}`} />
                                        <a className="download-bgm-btn" href={`${API_URL}${item.bgmPath}`} download target="_blank" rel="noreferrer">
                                            🎵 Download BGM
                                        </a>
                                    </div>
                                )}

                            </div>
                        </motion.div>
                    ))}
                </div>
            )}
        </div>
    )
}

/*
 * =====================================================================
 * SUMMARY OF MyStories.jsx
 * =====================================================================
 * Purpose: A dashboard gallery where users can view, manage, and download 
 *          all their previously generated AI content.
 * 
 * Main Functionality: 
 * 1. Fetches the user's history from the backend `/api/stories` endpoint.
 * 2. Displays generated content dynamically based on type (Script, Image, BGM).
 * 3. Incorporates a custom `NarrationPlayer` component that seamlessly switches 
 *    between native browser TTS (for English) and Google Cloud TTS (for regional 
 *    languages like Kannada and Hindi).
 * 4. Allows users to export raw text directly into formatted `.docx` files using 
 *    the `docx` library.
 * 
 * Connection: This page acts as the user's personal database vault, interacting 
 *             directly with the backend `StoryController`.
 * =====================================================================
 */