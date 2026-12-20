
import { useState, useRef } from "react" // Imports React hooks for state and element references
import { motion } from "framer-motion" // Imports animation library
import { jsPDF } from "jspdf" // Tool for generating PDF files in the browser
import { saveAs } from "file-saver" // Tool to trigger file downloads
import { Document, Packer, Paragraph, ImageRun, ExternalHyperlink, TextRun } from "docx" // Tools to create Word documents

import "./ScriptInput.css" // CSS styling

// The core engine page for generating scripts, images, and audio
export default function ScriptInput() {

    //--------------------------------------------------
    // STATES (Data Storage for the Page)
    //--------------------------------------------------

    const [mode, setMode] = useState("basic") // Toggles between Basic (forms) and Advanced (voice/file) input
    const [form, setForm] = useState({}) // Stores basic form data (genre, setting, etc)
    const [file, setFile] = useState(null) // Stores a file uploaded by the user
    const [loading, setLoading] = useState(false) // Tracks if the AI is currently thinking
    const [extractedText, setExtractedText] = useState("") // Stores text extracted from a PDF/TXT file

    const [pages, setPages] = useState([]) // Stores the generated script pages
    const [choicesPerPage, setChoicesPerPage] = useState({}) // Stores the "What happens next?" options

    const [progress, setProgress] = useState(0) // Tracks the progress bar percentage
    const [stepText, setStepText] = useState("") // Tracks the progress bar text

    const [pageCount, setPageCount] = useState(8) // Number of script pages to generate

    const [imagePrompt, setImagePrompt] = useState({}) // Stores image prompts per page
    const [images, setImages] = useState({}) // Stores generated image URLs per page
    const [imageLoading, setImageLoading] = useState({}) // Tracks loading state per image request

    const [bgmPrompt, setBgmPrompt] = useState({}) // Stores music prompts per page
    const [bgms, setBgms] = useState({}) // Stores generated audio blobs per page
    const [bgmLoading, setBgmLoading] = useState({}) // Tracks loading state per audio request

    const [translatedPages, setTranslatedPages] = useState([]) // Stores the translated version of the script

    const recognitionRef = useRef(null); // Reference to the browser's speech recognition engine

    //--------------------------------------------------
    // VOICE INPUT
    //--------------------------------------------------

    // Function to activate the microphone and transcribe speech to text
    const startVoiceInput = () => {
        // Check if the browser supports Speech Recognition (mostly Chrome)
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

        if (!SpeechRecognition) {
            alert("Voice input not supported in this browser");
            return;
        }

        const recognition = new SpeechRecognition();
        recognition.lang = "en-US";
        recognition.interimResults = false; // Only get final results

        // When speech is recognized, append it to the 'idea' field in the form state
        recognition.onresult = (event) => {
            const text = event.results[0][0].transcript;
            setForm(prev => ({ ...prev, idea: (prev.idea ? prev.idea + " " + text : text) }));
        };

        recognition.start();
        recognitionRef.current = recognition; // Save reference so we can stop it later if needed
    };

    //--------------------------------------------------
    // FORM HANDLERS
    //--------------------------------------------------

    const handleChange = (e) => {
        setForm({ ...form, [e.target.name]: e.target.value })
    }

    const handleFile = (e) => {
        setFile(e.target.files[0])
    }

    const handleDrop = (e) => {
        e.preventDefault()

        if (e.dataTransfer.files.length > 0) {
            setFile(e.dataTransfer.files[0])
        }
    }

    //--------------------------------------------------
    // FILE UPLOAD
    //--------------------------------------------------

    // Function to send the uploaded file to the backend for text extraction
    const uploadFile = async () => {

        if (!file) {
            alert("Upload file first")
            return
        }

        setLoading(true)

        try {
            // Package the file in a format the backend can read
            const formData = new FormData()
            formData.append("file", file)

            const token = localStorage.getItem("token");
            // Call the FileUploadController endpoint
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

            // If extraction succeeds, save the text to state so it can be used for generation
            if (data.text) {
                setExtractedText(data.text)
            }

        } catch {
            alert("Upload failed")
        }

        setLoading(false)
    }

    //--------------------------------------------------
    // PROGRESS SIMULATION
    //--------------------------------------------------

    const simulateProgress = async () => {

        const steps = [
            "📖 Generating outline...",
            "✍️ Writing Page 1...",
            "✍️ Writing Page 2...",
            "✍️ Writing Page 3...",
            "✍️ Writing Page 4...",
            "✍️ Writing Page 5...",
            "✍️ Writing Page 6...",
            "✍️ Writing Page 7...",
            "✍️ Writing Page 8...",
            "🎬 Finalizing Cinematic Scenes...",
            "🎼 Adding Atmosphere...",
            "✨ Polishing Dialogue..."
        ]

        for (let i = 0; i < steps.length; i++) {

            setStepText(steps[i])
            setProgress((i + 1) * (100 / steps.length))

            await new Promise((res) => setTimeout(res, 500))
        }

    }

    //--------------------------------------------------
    // EXTRACT CHOICES
    //--------------------------------------------------

    const extractChoices = (text, pageIndex) => {

        const lines = text.split("\n")

        const extracted = lines.filter(line =>
            line.trim().startsWith("1.") ||
            line.trim().startsWith("2.") ||
            line.trim().startsWith("3.")
        )

        setChoicesPerPage(prev => ({
            ...prev,
            [pageIndex]: extracted
        }))
    }

    //--------------------------------------------------
    // GENERATE SCRIPT
    //--------------------------------------------------

    // The main function that triggers the Groq AI to write the script
    const generateScript = async () => {

        setLoading(true)
        setPages([])
        setChoicesPerPage({})
        setProgress(0)

        simulateProgress() // Start fake progress bar animation

        try {
            // Decide what input to send based on the current UI mode
            const input =
                mode === "basic"
                    ? `Genre:${form.genre},Characters:${form.characters},Setting:${form.setting},Theme:${form.theme},Ending:${form.ending}`
                    : extractedText || form.idea

            const token = localStorage.getItem("token");
            // Call the ScriptController endpoint
            const res = await fetch(
                "http://localhost:8080/api/generate-script",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        ...(token ? { "Authorization": `Bearer ${token}` } : {})
                    },
                    body: JSON.stringify({
                        input: input,
                        pages: pageCount // Tell AI how long the story should be
                    })
                }
            )

            const data = await res.json()

            if (data.pages) {
                // Save the generated script array to state
                setPages(data.pages)

                // Look for numbered lists to extract interactive choices
                data.pages.forEach((p, i) => {
                    extractChoices(p, i)
                })

                setStepText("✅ Completed")
                setProgress(100)

            } else if (data.error) {
                alert("Generation failed: " + data.error)
            }

        } catch (err) {
            alert("Generation failed")
        }

        setLoading(false)
    }

    //--------------------------------------------------
    // CONTINUE STORY
    //--------------------------------------------------

    const handleChoice = async (choice, pageIndex) => {

        setLoading(true)

        try {

            // Ensure we generate at least 1 page so we can continue infinitely after the target pageCount
            const remaining = Math.max(1, pageCount - (pageIndex + 1))

            // Provide richer narrative context by passing up to the last 2 pages instead of just the immediate one
            const contextPage = pages.slice(Math.max(0, pageIndex - 1), pageIndex + 1).join("\n\n");

            const token = localStorage.getItem("token");
            const res = await fetch(
                "http://localhost:8080/api/continue-story",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        ...(token ? { "Authorization": `Bearer ${token}` } : {})
                    },
                    body: JSON.stringify({
                        story: contextPage,
                        choice: choice,
                        remainingPages: remaining
                    })
                }
            )

            const data = await res.json()

            if (data.pages) {

                const updatedPages = [
                    ...pages.slice(0, pageIndex + 1),
                    ...data.pages
                ]

                setPages(updatedPages)

                data.pages.forEach((p, i) => {
                    extractChoices(p, pageIndex + 1 + i)
                })
            } else if (data.error) {
                alert("Continue failed: " + data.error)
            }

        } catch {
            alert("Continue failed")
        }

        setLoading(false)
    }
    //--------------------------------------------------
    // IMAGE GENERATION
    //--------------------------------------------------

    const generateImage = async (pageIndex) => {

        const prompt = imagePrompt[pageIndex]

        if (!prompt) {
            alert("Enter image prompt")
            return
        }

        setImageLoading(prev => ({
            ...prev,
            [pageIndex]: true
        }))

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

            if (data.error) {
                alert("Image fallback or error: " + data.error)
            } else if (data.imageUrl) {

                setImages(prev => ({
                    ...prev,
                    [pageIndex]: [
                        ...(prev[pageIndex] || []),
                        data.imageUrl
                    ]
                }))

            }

        } catch {
            alert("Image failed")
        }

        setImageLoading(prev => ({
            ...prev,
            [pageIndex]: false
        }))
    }
    //--------------------------------------------------
    // BGM GENERATION
    //--------------------------------------------------

    const generateBGM = async (i) => {

        const prompt = bgmPrompt[i]

        if (!prompt) {
            alert("Enter BGM prompt")
            return
        }

        setBgmLoading(prev => ({
            ...prev,
            [i]: true
        }))

        try {

            const res = await fetch(
                `http://localhost:8001/generate-wav?query=${encodeURIComponent(prompt)}`
            )

            const blob = await res.blob()

            // URL for audio player
            const url = URL.createObjectURL(blob)

            // Store everything (IMPORTANT)
            setBgms(prev => ({
                ...prev,
                [i]: {
                    url,   // for <audio>
                    blob   // for download / PDF link
                }
            }))

        } catch (err) {
            alert("BGM generation failed")
        }

        setBgmLoading(prev => ({
            ...prev,
            [i]: false
        }))
    }
    const [selectedLanguage, setSelectedLanguage] = useState("")
    const [showDownloadModal, setShowDownloadModal] = useState(false)
    const [downloadFormat, setDownloadFormat] = useState("")

    //--------------------------------------------------
    // TRANSLATE SCRIPT
    //--------------------------------------------------

    // Function to translate the entire generated script into a different language
    const convertLanguage = async (targetLanguage) => {

        if (!targetLanguage) {
            setTranslatedPages([]) // Reset if "Original Language" is selected
            return
        }

        setLoading(true)

        // Strip out the interactive choices (1., 2., 3.) before translating so the output looks clean in the PDF
        const cleanedPagesForTranslation = pages.map(p => {
            return p.split("\n").filter(line => {
                const t = line.trim();
                return !(
                    t.startsWith("1.") ||
                    t.startsWith("2.") ||
                    t.startsWith("3.") ||
                    t.toLowerCase().includes("what happens next") ||
                    t.toLowerCase().includes("choices")
                );
            }).join("\n");
        });

        try {
            const token = localStorage.getItem("token");
            // Send the clean English text to the translation API
            const res = await fetch(
                "http://localhost:8080/api/translate-script",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        ...(token ? { "Authorization": `Bearer ${token}` } : {})
                    },
                    body: JSON.stringify({
                        pages: cleanedPagesForTranslation,
                        language: targetLanguage // e.g., "Hindi"
                    })
                }
            )

            const data = await res.json()

            if (data.pages) {
                // Save the translated version in parallel with the English version
                setTranslatedPages(data.pages)
            } else if (data.error) {
                alert("Translation API error: " + data.error)
            }

        } catch {
            alert("Translation failed")
        }

        setLoading(false)
    }

    //--------------------------------------------------
    // PROCESS DOWNLOAD & TRANSLATE
    //--------------------------------------------------

    const processDownload = async () => {

        let finalPages = translatedPages.length > 0
            ? translatedPages
            : pages;

        if (downloadFormat === "pdf") {
            await downloadPDF(finalPages);
        } else {
            await downloadWord(finalPages);
        }

        setShowDownloadModal(false);
    }


    //--------------------------------------------------
    // SAVE TO MONGODB
    //--------------------------------------------------

    const saveStory = async () => {
        setLoading(true)

        try {
            // Generate PDF Blob
            const doc = new jsPDF()
            let targetPages = translatedPages.length > 0 ? translatedPages : pages;

            let fullScriptText = "";
            for (let i = 0; i < targetPages.length; i++) {
                const p = targetPages[i]
                const cleanText = p.split("\n").filter(line => {
                    const t = line.trim();
                    return !(t.startsWith("1.") || t.startsWith("2.") || t.startsWith("3.") || t.toLowerCase().includes("what happens next") || t.toLowerCase().includes("choices"));
                }).join("\n");

                fullScriptText += cleanText + "\n\n";

                if (i !== 0) doc.addPage()
                let yOffset = 10
                doc.text(`Page ${i + 1}`, 10, yOffset)
                yOffset += 10
                const split = doc.splitTextToSize(cleanText, 180)
                doc.text(split, 10, yOffset)
                //--------------------------------------------------
                // IMAGES
                //--------------------------------------------------

                if (images[i] && images[i].length > 0) {

                    images[i].forEach(img => {

                        if (yOffset > 200) {
                            doc.addPage()
                            yOffset = 20
                        }

                        doc.addImage(img, 'JPEG', 10, yOffset, 150, 80)
                        yOffset += 90
                    })
                }

                //--------------------------------------------------
                // BGM (WITH CLICKABLE LINK)
                //--------------------------------------------------

                if (bgms[i]) {

                    if (yOffset > 270) {
                        doc.addPage()
                        yOffset = 20
                    }

                    // BGM text
                    doc.text(`🎵 BGM: ${bgmPrompt[i]}`, 10, yOffset)
                    yOffset += 8

                    // BEST: Backend API link (works everywhere)
                    const apiUrl = `http://localhost:8001/generate-wav?query=${encodeURIComponent(bgmPrompt[i])}`

                    doc.setTextColor(0, 0, 255) // blue link

                    doc.textWithLink("⬇ Click to download audio", 10, yOffset, {
                        url: apiUrl
                    })

                    doc.setTextColor(0, 0, 0) // reset color
                    yOffset += 10
                }
            }

            const scriptBlob = doc.output('blob')

            const formData = new FormData()
            formData.append("title", form.genre ? `${form.genre} Story` : "Generated Script")
            formData.append("type", "full_story")
            formData.append("scriptText", fullScriptText)
            formData.append("script", scriptBlob, "Script.pdf")
            formData.append("language", selectedLanguage || "English")

            // Wait, we can optionally upload images and bgm here if they exist in state!
            // But doing so might hit huge upload sizes all at once for many pages.
            // Let's just upload the script document as requested first for stability.

            const token = localStorage.getItem("token");
            const res = await fetch("http://localhost:8080/api/stories/save", {
                method: "POST",
                headers: {
                    ...(token ? { "Authorization": `Bearer ${token}` } : {})
                },
                body: formData
            })

            if (res.ok) {
                alert("Story saved to My Stories!")
            } else {
                alert("Failed to save story to database")
            }
        } catch (e) {
            console.error(e)
            alert("Failed to save story")
        }

        setLoading(false)
    }

    //--------------------------------------------------
    // DOWNLOAD PDF
    //--------------------------------------------------

    const downloadPDF = async (pagesToPrint) => {

        const doc = new jsPDF()
        const targetPages = pagesToPrint || pages;

        for (let i = 0; i < targetPages.length; i++) {

            const p = targetPages[i]

            const cleanText = p.split("\n").filter(line => {
                const t = line.trim();
                return !(
                    t.startsWith("1.") ||
                    t.startsWith("2.") ||
                    t.startsWith("3.") ||
                    t.toLowerCase().includes("what happens next") ||
                    t.toLowerCase().includes("choices")
                );
            }).join("\n");

            if (i !== 0) doc.addPage()

            let yOffset = 10

            // Title
            doc.text(`Page ${i + 1}`, 10, yOffset)
            yOffset += 10

            // Story text
            const split = doc.splitTextToSize(cleanText, 180)
            doc.text(split, 10, yOffset)
            yOffset += (split.length * 7)

            //--------------------------------------------------
            // IMAGES
            //--------------------------------------------------

            if (images[i] && images[i].length > 0) {

                images[i].forEach(img => {

                    if (yOffset > 200) {
                        doc.addPage()
                        yOffset = 20
                    }

                    doc.addImage(img, 'JPEG', 10, yOffset, 150, 80)
                    yOffset += 90
                })
            }

            //--------------------------------------------------
            // BGM (WITH CLICKABLE LINK)
            //--------------------------------------------------

            if (bgms[i]) {

                if (yOffset > 270) {
                    doc.addPage()
                    yOffset = 20
                }

                // BGM text
                doc.text(`🎵 BGM: ${bgmPrompt[i]}`, 10, yOffset)
                yOffset += 8

                // BEST: Backend API link (works everywhere)
                const apiUrl = `http://localhost:8001/generate-wav?query=${encodeURIComponent(bgmPrompt[i])}`

                doc.setTextColor(0, 0, 255) // blue link

                doc.textWithLink("⬇ Click to download audio", 10, yOffset, {
                    url: apiUrl
                })

                doc.setTextColor(0, 0, 0) // reset color
                yOffset += 10
            }
        }

        doc.save("Script.pdf")
    }
    //--------------------------------------------------
    // DOWNLOAD WORD
    //--------------------------------------------------

    const downloadWord = async (pagesToPrint) => {

        const children = []
        const targetPages = pagesToPrint || pages;

        for (let i = 0; i < targetPages.length; i++) {
            const p = targetPages[i];

            const cleanText = p.split("\n").filter(line => {
                const t = line.trim();
                return !(
                    t.startsWith("1.") ||
                    t.startsWith("2.") ||
                    t.startsWith("3.") ||
                    t.toLowerCase().includes("what happens next") ||
                    t.toLowerCase().includes("choices")
                );
            }).join("\n");

            children.push(
                new Paragraph({
                    text: `Page ${i + 1}`,
                    pageBreakBefore: i > 0
                })
            )

            const lines = cleanText.split("\n");
            lines.forEach(line => {
                if (line) {
                    children.push(
                        new Paragraph({
                            text: line
                        })
                    )
                }
            });

            if (images[i] && images[i].length > 0) {
                images[i].forEach(img => {
                    try {
                        const base64Data = img.split(',')[1];
                        const binaryString = window.atob(base64Data);
                        const len = binaryString.length;
                        const bytes = new Uint8Array(len);
                        for (let j = 0; j < len; j++) {
                            bytes[j] = binaryString.charCodeAt(j);
                        }
                        children.push(
                            new Paragraph({
                                children: [
                                    new ImageRun({
                                        data: bytes,
                                        transformation: {
                                            width: 400,
                                            height: 250,
                                        },
                                    })
                                ]
                            })
                        )
                    } catch (e) {
                        console.error("Failed to append image to Word:", e);
                    }
                });
            }

            if (bgms[i]) {
                const apiUrl = `http://localhost:8001/generate-wav?query=${encodeURIComponent(bgmPrompt[i])}`;

                children.push(
                    new Paragraph({
                        text: `🎵 BGM: ${bgmPrompt[i]}`
                    }),
                    new Paragraph({
                        children: [
                            new ExternalHyperlink({
                                children: [
                                    new TextRun({
                                        text: "⬇ Click to download audio",
                                        color: "0563C1",
                                        underline: {}
                                    }),
                                ],
                                link: apiUrl,
                            })
                        ]
                    })
                )

                setTimeout(() => {
                    saveAs(bgms[i].blob || bgms[i], `Page_${i + 1}_BGM.wav`);
                }, i * 500);
            }
        }

        const doc = new Document({
            sections: [
                {
                    children
                }
            ]
        })

        const blob = await Packer.toBlob(doc)

        saveAs(blob, "Script.docx")
    }

    //--------------------------------------------------
    // UI
    //--------------------------------------------------

    return (

        <div className="container">

            <h1 className="page-title">
                🎬 AI Cinematic Story Generator
            </h1>

            {/* Toggle */}

            <div className="toggle">

                <button
                    className={mode === "basic" ? "active" : ""}
                    onClick={() => setMode("basic")}
                >
                    Basic
                </button>

                <button
                    className={mode === "advanced" ? "active" : ""}
                    onClick={() => setMode("advanced")}
                >
                    Advanced
                </button>

            </div>

            {/* Form */}

            <motion.div
                className="glass form-box"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
            >

                {mode === "basic" && (

                    <div className="grid">

                        <input name="genre" placeholder="Genre" onChange={handleChange} />
                        <input name="characters" placeholder="Characters" onChange={handleChange} />
                        <input name="setting" placeholder="Setting" onChange={handleChange} />
                        <input name="theme" placeholder="Theme" onChange={handleChange} />
                        <input name="ending" placeholder="Ending" onChange={handleChange} />

                    </div>

                )}

                {mode === "advanced" && (

                    <>

                        <div className="voice-input-wrapper">
                            <textarea
                                className="big-text"
                                name="idea"
                                placeholder="Story idea"
                                value={form.idea || ""}
                                onChange={handleChange}
                            />
                            <button className="mic-btn" onClick={startVoiceInput} title="Voice Input">
                                🎤
                            </button>
                        </div>

                        <div
                            className="drop-zone"
                            onDragOver={(e) => e.preventDefault()}
                            onDrop={handleDrop}
                        >
                            Drag file here
                            <input
                                type="file"
                                onChange={handleFile}
                            />
                        </div>

                        <button
                            className="main-btn"
                            onClick={uploadFile}
                        >
                            Extract Text
                        </button>

                        {extractedText && (

                            <textarea
                                className="big-text"
                                value={extractedText}
                                readOnly
                            />

                        )}

                    </>
                )}

                <input
                    type="number"
                    value={pageCount}
                    onChange={(e) => setPageCount(e.target.value)}
                />

                <button
                    className="main-btn"
                    onClick={generateScript}
                >
                    {loading ? "Generating..." : "Generate Script"}
                </button>

                {loading && (

                    <div className="progress-box">

                        <p>{stepText}</p>

                        <div className="progress-bar">
                            <div
                                className="progress-fill"
                                style={{ width: `${progress}%` }}
                            />
                        </div>

                    </div>

                )}

            </motion.div>

            {/* OUTPUT */}

            {pages.length > 0 && (

                <div className="script-container">

                    {!showDownloadModal ? (
                        <div className="download-bar">
                            <button onClick={() => { setDownloadFormat("pdf"); setShowDownloadModal(true); }}>
                                Download PDF
                            </button>
                            <button onClick={() => { setDownloadFormat("word"); setShowDownloadModal(true); }}>
                                Download Word
                            </button>
                            <button style={{ background: '#e17055' }} onClick={saveStory} disabled={loading}>
                                {loading ? "Saving..." : "Save to My Stories"}
                            </button>
                        </div>
                    ) : (
                        <motion.div
                            className="glass form-box"
                            initial={{ opacity: 0, y: -10 }}
                            animate={{ opacity: 1, y: 0 }}
                            style={{ margin: '20px auto', maxWidth: '600px' }}
                        >
                            <h3>Convert & Download Options</h3>
                            <p style={{ marginBottom: "15px" }}>Would you like to translate the script before downloading? (Leave as 'Original' to skip translation)</p>

                            <select
                                value={selectedLanguage}
                                onChange={(e) => {
                                    const newLang = e.target.value;
                                    setSelectedLanguage(newLang)
                                    convertLanguage(newLang)
                                }}
                                style={{ padding: '12px', width: '100%', marginBottom: '20px', borderRadius: '8px', border: '2px solid #6c5ce7', outline: 'none', background: '#ffffff', color: '#333333', fontSize: '16px', fontWeight: 'bold' }}
                            >
                                <option value="" style={{ color: 'black' }}>Original Language</option>
                                <option value="Hindi" style={{ color: 'black' }}>Hindi</option>
                                <option value="Kannada" style={{ color: 'black' }}>Kannada</option>
                                <option value="Tamil" style={{ color: 'black' }}>Tamil</option>
                                <option value="Telugu" style={{ color: 'black' }}>Telugu</option>
                                <option value="Malayalam" style={{ color: 'black' }}>Malayalam</option>
                                <option value="Spanish" style={{ color: 'black' }}>Spanish</option>
                                <option value="French" style={{ color: 'black' }}>French</option>
                                <option value="German" style={{ color: 'black' }}>German</option>
                                <option value="Japanese" style={{ color: 'black' }}>Japanese</option>
                                <option value="Chinese" style={{ color: 'black' }}>Chinese</option>
                            </select>

                            <div style={{ display: 'flex', gap: '10px' }}>
                                <button
                                    className="main-btn"
                                    onClick={processDownload}
                                    disabled={loading}
                                    style={{ opacity: loading ? 0.6 : 1 }}
                                >
                                    {loading ? "Translating..." : "Confirm Download"}
                                </button>
                                <button className="main-btn" style={{ background: '#e17055' }} onClick={saveStory} disabled={loading}>
                                    Save to My Stories
                                </button>
                                <button className="main-btn" style={{ background: '#555' }} onClick={() => setShowDownloadModal(false)}>
                                    Cancel
                                </button>
                            </div>
                        </motion.div>
                    )}

                    {pages.map((p, i) => (

                        <div key={i} className="script-page">

                            <h3>Page {i + 1}</h3>

                            <p>{p}</p>

                            {/* Image */}

                            <div className="image-box">

                                <input
                                    placeholder="Image prompt"
                                    value={imagePrompt[i] || ""}
                                    onChange={(e) =>
                                        setImagePrompt(prev => ({
                                            ...prev,
                                            [i]: e.target.value
                                        }))
                                    }
                                />

                                <button
                                    onClick={() => generateImage(i)}
                                    disabled={imageLoading[i]}
                                >
                                    {imageLoading[i] ? "Generating Image..." : "Generate Image"}
                                </button>

                                <div className="image-grid">

                                    {images[i]?.map((img, index) => (

                                        <img
                                            key={index}
                                            src={img}
                                            alt=""
                                        />

                                    ))}

                                </div>

                            </div>

                            {/* BGM */}

                            <div className="bgm-box">

                                <input
                                    placeholder="BGM prompt"
                                    value={bgmPrompt[i] || ""}
                                    onChange={(e) =>
                                        setBgmPrompt(prev => ({
                                            ...prev,
                                            [i]: e.target.value
                                        }))
                                    }
                                />

                                <button
                                    onClick={() => generateBGM(i)}
                                    disabled={bgmLoading[i]}
                                >
                                    {bgmLoading[i] ? "Retrieving BGM..." : "Retrieve BGM"}
                                </button>

                                {bgms[i] && (
                                    <audio
                                        controls
                                        src={bgms[i].url}
                                    />
                                )}

                            </div>

                            {/* Choices */}

                            {choicesPerPage[i] && choicesPerPage[i].length > 0 && (

                                <div className="choices">

                                    <h3>
                                        What happens next?
                                    </h3>

                                    {choicesPerPage[i].map((c, index) => (

                                        <button
                                            key={index}
                                            onClick={() => handleChoice(c, i)}
                                        >
                                            {c}
                                        </button>

                                    ))}

                                </div>

                            )}

                        </div>

                    ))}

                </div>

            )}

        </div>

    )
}

/*
 * =====================================================================
 * SUMMARY OF ScriptInput.jsx
 * =====================================================================
 * Purpose: This is the core engine of the Story AI platform. It handles 
 *          the entire lifecycle of story creation, from input to generation 
 *          to export.
 * 
 * Main Functionality: 
 * 1. Handles multi-modal input (Forms, Voice Recording, PDF/TXT File Uploads).
 * 2. Communicates with `ScriptController` to generate multi-page scripts.
 * 3. Handles interactive "Continue Story" logic based on user choices.
 * 4. Triggers Image and BGM generation per page.
 * 5. Uses `jsPDF` and `docx` to assemble all generated assets (Text, Images, Audio links) 
 *    into downloadable, formatted documents natively in the browser.
 * 6. Supports full-script translation before export.
 * 
 * Connection: This file relies heavily on ALL backend controllers (`FileUploadController`, 
 *             `ScriptController`, `StoryController`) and external Python audio services.
 * =====================================================================
 */