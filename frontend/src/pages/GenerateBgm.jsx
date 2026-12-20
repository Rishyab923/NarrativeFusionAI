import { useState } from "react" // Imports React hook for state management
import { motion } from "framer-motion" // Imports animation library for smooth UI
import "./GenerateBgm.css" // Imports CSS styles for this page

export default function GenerateBgm() {

    // State to hold the text prompt describing the desired music
    const [text, setText] = useState("")
    // State to hold a user-uploaded file (PDF or TXT)
    const [file, setFile] = useState(null)
    // State to track if the AI is currently generating audio
    const [loading, setLoading] = useState(false)
    // State to store an array of generated audio files
    const [bgms, setBgms] = useState([])
    // State to highlight the drag-and-drop zone when a file is hovering
    const [dragActive, setDragActive] = useState(false)
    // State to track if voice recording is active
    const [isListening, setIsListening] = useState(false)

    //-------------------------------------
    // FILE HANDLING
    //-------------------------------------

    // Stores the file when manually selected
    const handleFile = (file) => {
        if (file) setFile(file)
    }

    // Stores the file when dragged and dropped into the UI
    const handleDrop = (e) => {
        e.preventDefault()
        setDragActive(false)
        handleFile(e.dataTransfer.files[0])
    }

    // Changes the drop zone styling when dragging over it
    const handleDragOver = (e) => {
        e.preventDefault()
        setDragActive(true)
    }

    // Resets the drop zone styling when the dragged file leaves
    const handleDragLeave = () => {
        setDragActive(false)
    }

    //-------------------------------------
    // EXTRACT TEXT
    //-------------------------------------

    // Sends the uploaded document to the backend to extract text for the music prompt
    const extractFile = async () => {

        if (!file) {
            alert("Upload file first")
            return
        }

        const formData = new FormData()
        formData.append("file", file)

        const token = localStorage.getItem("token");
        const res = await fetch("http://localhost:8080/api/upload-story-file", {
            method: "POST",
            headers: {
                ...(token ? { "Authorization": `Bearer ${token}` } : {})
            },
            body: formData
        })

        const data = await res.json()

        if (data.text) {
            setText(data.text) // Automatically fill the prompt input with extracted text
        }
    }

    //-------------------------------------
    // GENERATE BGM
    //-------------------------------------

    // Sends the prompt directly to the Python AI service to generate a .wav file
    const generateBgm = async () => {

        if (!text) {
            alert("Enter prompt")
            return
        }

        setLoading(true)

        try {
            // NOTE: Calls the Python service (port 8001) directly, bypassing Spring Boot
            const res = await fetch(
                `http://localhost:8001/generate-wav?query=${encodeURIComponent(text)}`
            )

            // Convert the response stream into a usable audio file blob
            const blob = await res.blob()
            const url = URL.createObjectURL(blob)

            // Save the audio URL so it can be played in the browser
            setBgms(prev => [...prev, { prompt: text, url }])
            setText("") // Clear input

        } catch {
            alert("BGM failed")
        }

        setLoading(false)
    }

    //-------------------------------------
    // SAVE TO MONGODB
    //-------------------------------------

    // Saves the generated background music permanently to the "My Stories" dashboard
    const saveBgm = async (audio) => {
        try {
            const blob = await fetch(audio.url).then(r => r.blob())

            const formData = new FormData()
            formData.append("title", audio.prompt || "Generated BGM")
            formData.append("type", "standalone_bgm")
            formData.append("bgm", blob, "bgm.wav")

            const token = localStorage.getItem("token")

            const res = await fetch("http://localhost:8080/api/stories/save", {
                method: "POST",
                headers: {
                    ...(token ? { "Authorization": `Bearer ${token}` } : {})
                },
                body: formData
            })

            if (res.ok) alert("Saved to My Stories!")
            else alert("Failed to save")

        } catch {
            alert("Error saving")
        }
    }

    //-------------------------------------
    // VOICE INPUT
    //-------------------------------------

    // Activates the browser's microphone for speech-to-text prompt input
    const handleVoiceInput = () => {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
        if (!SpeechRecognition) {
            alert("Your browser does not support Speech Recognition.")
            return
        }

        const recognition = new SpeechRecognition()
        recognition.continuous = false
        recognition.interimResults = false

        recognition.onstart = () => setIsListening(true)
        recognition.onend = () => setIsListening(false)

        recognition.onresult = (event) => {
            const transcript = event.results[0][0].transcript
            setText((prev) => prev ? prev + " " + transcript : transcript)
        }

        recognition.start()
    }

    //-------------------------------------
    // UI
    //-------------------------------------

    return (
        <div className="bgm-container">

            <h1>🎵 Background Music Retrieval</h1>

            <motion.div
                className="bgm-box"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
            >

                <div className="input-group">
                    <textarea
                        placeholder="Enter BGM Description"
                        value={text}
                        onChange={(e) => setText(e.target.value)}
                    />
                    <button
                        className={`voice-btn ${isListening ? "listening" : ""}`}
                        onClick={handleVoiceInput}
                    >
                        {isListening ? "🔴 Listening..." : "🎤 Voice Input"}
                    </button>
                </div>

                {/* 🔥 DRAG & DROP FILE ZONE */}
                <div
                    className={`upload-box ${dragActive ? "active" : ""}`}
                    onDrop={handleDrop}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                >
                    <p>
                        {file
                            ? `📄 ${file.name}`
                            : "⬆️ Drag & Drop or Click to Upload"}
                    </p>

                    <input
                        type="file"
                        onChange={(e) => handleFile(e.target.files[0])}
                    />
                </div>

                <button className="generate-btn" onClick={extractFile}>
                    Extract Text
                </button>

                <button className="generate-btn" onClick={generateBgm}>
                    {loading ? "Generating..." : "Generate BGM"}
                </button>

                {/* List of generated audio tracks */}
                <div className="audio-grid">

                    {bgms.map((audio, index) => (
                        <div key={index} className="audio-card">

                            <p className="prompt">{audio.prompt}</p>

                            {/* HTML5 Audio Player */}
                            <audio controls src={audio.url} />

                            <a href={audio.url} download={`bgm_${index}.wav`}>
                                Download
                            </a>

                            <button onClick={() => saveBgm(audio)}>
                                Save to My Stories
                            </button>

                        </div>
                    ))}

                </div>

            </motion.div>

        </div>
    )
}

/*
 * =====================================================================
 * SUMMARY OF GenerateBgm.jsx
 * =====================================================================
 * Purpose: A standalone tool for users to generate background music 
 *          using AI based on text or voice prompts.
 * 
 * Main Functionality: 
 * 1. Accepts text prompts, voice prompts, and document uploads.
 * 2. Communicates DIRECTLY with the Python MusicGen service running on port 8001.
 * 3. Renders native HTML5 `<audio>` players to preview the generated .wav files.
 * 4. Allows users to download the audio or save it to their MongoDB dashboard.
 * 
 * Connection: Connects to `FileUploadController` for document extraction, 
 *             and directly calls the Python fastAPI `/generate-wav` endpoint.
 * =====================================================================
 */