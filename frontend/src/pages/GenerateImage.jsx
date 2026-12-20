import { useState } from "react" // Imports React hook for managing state
import { motion } from "framer-motion" // Imports animation library for smooth UI transitions
import "./GenerateImage.css" // Imports CSS styles for this page

export default function GenerateImage() {

    // State to hold the text prompt for the image
    const [text, setText] = useState("")
    // State to hold a user-uploaded file (PDF or text)
    const [file, setFile] = useState(null)
    // State to track if the AI is currently generating an image
    const [loading, setLoading] = useState(false)
    // State to hold text extracted from an uploaded file
    const [extractedText, setExtractedText] = useState("")
    // State to store an array of generated image objects
    const [images, setImages] = useState([])
    // State to show whether the microphone is actively listening
    const [isListening, setIsListening] = useState(false)

    //-------------------------------------
    // FILE HANDLING
    //-------------------------------------

    // Triggers when a user selects a file via the file input button
    const handleFile = (e) => {
        setFile(e.target.files[0])
    }

    // Triggers when a user drags and drops a file onto the drop zone
    const handleDrop = (e) => {
        e.preventDefault()

        if (e.dataTransfer.files.length > 0) {
            setFile(e.dataTransfer.files[0])
        }
    }

    //-------------------------------------
    // EXTRACT TEXT
    //-------------------------------------

    // Sends the uploaded file to the Spring Boot backend to extract readable text
    const extractFile = async () => {

        if (!file) {
            alert("Upload file first")
            return
        }

        const formData = new FormData()
        formData.append("file", file)

        try {
            const token = localStorage.getItem("token");
            const res = await fetch(
                "http://localhost:8080/api/upload-story-file",
                {
                    method: "POST",
                    headers: {
                        ...(token ? { "Authorization": `Bearer ${token}` } : {})
                    },
                    body: formData
                }
            )

            const data = await res.json()

            // If text is successfully extracted, put it into the text box automatically
            if (data.text) {
                setExtractedText(data.text)
                setText(data.text)
            }

        } catch {
            alert("Extraction failed")
        }
    }

    //-------------------------------------
    // GENERATE IMAGE
    //-------------------------------------

    // Sends the text prompt to the Spring Boot backend to generate an image
    const generateImage = async () => {

        const prompt = text

        if (!prompt) {
            alert("Enter prompt")
            return
        }

        setLoading(true)

        try {
            const token = localStorage.getItem("token");
            const res = await fetch(
                "http://localhost:8080/api/generate-image",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        ...(token ? { "Authorization": `Bearer ${token}` } : {})
                    },
                    body: JSON.stringify({
                        prompt: prompt
                    })
                }
            )

            const data = await res.json()

            // If an image URL is returned, add it to the list of displayed images
            if (data.imageUrl) {
                setImages(prev => [
                    ...prev,
                    {
                        prompt: prompt,
                        url: data.imageUrl
                    }
                ])

                setText("") // Clear the text box for the next prompt
            }

        } catch {
            alert("Image generation failed")
        }

        setLoading(false)
    }

    //-------------------------------------
    // SAVE TO MONGODB
    //-------------------------------------

    // Saves the generated image permanently to the database so it appears in "My Stories"
    const saveImage = async (img) => {
        try {
            // Because img.url is likely a base64 string, we convert it to a binary Blob
            const blob = await fetch(img.url).then(r => r.blob());

            const formData = new FormData()
            formData.append("title", img.prompt || "Generated Image")
            formData.append("type", "standalone_image")
            formData.append("images", blob, "image.jpg")

            const token = localStorage.getItem("token")
            const res = await fetch("http://localhost:8080/api/stories/save", {
                method: "POST",
                headers: {
                    ...(token ? { "Authorization": `Bearer ${token}` } : {})
                },
                body: formData
            })

            if (res.ok) {
                alert("Saved to My Stories!")
            } else {
                alert("Failed to save to database")
            }
        } catch {
            alert("Failed to save to database")
        }
    }

    //-------------------------------------
    // VOICE INPUT
    //-------------------------------------

    // Activates the browser's microphone to convert speech to text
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

        <div className="image-container">

            <h1>🎨 Generate AI Images</h1>

            <motion.div
                className="image-box"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
            >

                {/* Text input area with voice button */}
                <div className="input-group">
                    <textarea
                        placeholder="Enter Image Description..."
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

                {/* File drop zone */}
                <div
                    className="drop-zone"
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={handleDrop}
                >
                    Upload File
                    <input
                        type="file"
                        onChange={handleFile}
                    />
                </div>

                {/* Action Buttons */}
                <button
                    className="extract-btn"
                    onClick={extractFile}
                >
                    Extract Text
                </button>

                <button
                    className="generate-btn"
                    onClick={generateImage}
                >
                    {loading ? "Generating..." : "Generate Image"}
                </button>

                {/* MULTIPLE IMAGES DISPLAY */}
                <div className="image-grid">

                    {images.map((img, index) => (

                        <div
                            key={index}
                            className="image-card"
                        >

                            <p className="prompt">
                                {img.prompt}
                            </p>

                            <img
                                src={img.url}
                                alt=""
                            />

                            <a
                                href={img.url}
                                download={`image_${index}.png`}
                            >
                                Download
                            </a>

                            <button
                                style={{ marginTop: '10px', background: '#e17055', color: 'white', padding: '8px', border: 'none', borderRadius: '8px', width: '100%', cursor: 'pointer' }}
                                onClick={() => saveImage(img)}
                            >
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
 * SUMMARY OF GenerateImage.jsx
 * =====================================================================
 * Purpose: A standalone tool for users to generate AI images based on text, 
 *          voice, or file uploads, without needing to create a full story.
 * 
 * Main Functionality: 
 * 1. Accepts text prompts, voice prompts, and PDF/TXT file uploads.
 * 2. Calls the backend API (`/api/generate-image`) to fetch AI-generated images.
 * 3. Displays a grid of generated images that users can download locally.
 * 4. Allows saving images directly to the user's MongoDB "My Stories" dashboard.
 * 
 * Connection: Communicates with `FileUploadController` for text extraction, 
 *             `ScriptController` for image generation, and `StoryController` for saving.
 * =====================================================================
 */