import { useEffect, useRef, useState } from "react"; // React hooks for state and element references
import "./AskAI.css"; // CSS styling

export default function AskAI() {
    // State to hold the user's current question
    const [question, setQuestion] = useState("");
    // State to hold the full conversation history (array of message objects)
    const [chat, setChat] = useState([]);
    // State to show the typing indicator
    const [loading, setLoading] = useState(false);

    // Reference to automatically scroll to the bottom of the chat
    const chatEndRef = useRef(null);
    // Reference to control the browser's speech recognition
    const recognitionRef = useRef(null);

    // Auto scroll down whenever the chat array updates or it starts loading
    useEffect(() => {
        chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [chat, loading]);

    // ==============================
    // TEXT-TO-SPEECH (AI VOICE)
    // ==============================
    // Uses the browser's built-in synthesis to speak the AI's response aloud
    const speak = (text) => {
        const speech = new SpeechSynthesisUtterance(text);
        speech.lang = "en-US";
        speech.rate = 1;
        speech.pitch = 1;
        window.speechSynthesis.speak(speech);
    };

    // ==============================
    // SPEECH-TO-TEXT (VOICE INPUT)
    // ==============================
    // Allows the user to ask questions using their microphone
    const startVoiceInput = () => {
        const SpeechRecognition =
            window.SpeechRecognition || window.webkitSpeechRecognition;

        if (!SpeechRecognition) {
            alert("Voice input not supported in this browser");
            return;
        }

        const recognition = new SpeechRecognition();
        recognition.lang = "en-US";
        recognition.interimResults = false;

        recognition.onresult = (event) => {
            const text = event.results[0][0].transcript;
            setQuestion(text);
        };

        recognition.start();
        recognitionRef.current = recognition;
    };

    // ==============================
    // STREAMING EFFECT (FAKE STREAM)
    // ==============================
    // Gives the illusion that the AI is typing the answer word-by-word
    const streamText = (text, callback) => {
        const words = text.split(" ");
        let current = "";

        let i = 0;

        const interval = setInterval(() => {
            if (i < words.length) {
                current += words[i] + " ";
                callback(current);
                i++;
            } else {
                clearInterval(interval);
            }
        }, 40); // speed of streaming in milliseconds
    };

    // ==============================
    // ASK AI
    // ==============================
    // Sends the question to the Python RAG backend to get a response
    const askAI = async () => {
        if (!question.trim() || loading) return;

        // Create the user message object
        const userMsg = {
            type: "user",
            text: question,
        };

        // Add user message to UI immediately
        setChat((prev) => [...prev, userMsg]);

        const currentQuestion = question;
        setQuestion(""); // clear input box
        setLoading(true);

        try {
            // Note: This calls the Python RAG server running on port 5001
            const res = await fetch("http://localhost:5001/ask", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ question: currentQuestion }),
            });

            const data = await res.json();

            // add empty AI message placeholder first
            setChat((prev) => [
                ...prev,
                { type: "ai", text: "" },
            ]);

            // STREAM RESPONSE WORD BY WORD
            streamText(data.answer || "No response", (streamedText) => {
                setChat((prev) => {
                    const updated = [...prev];
                    updated[updated.length - 1] = {
                        type: "ai",
                        text: streamedText,
                    };
                    return updated;
                });
            });

            // Read the answer aloud after a short delay
            setTimeout(() => {
                speak(data.answer || "");
            }, 800);

        } catch (error) {
            setChat((prev) => [
                ...prev,
                {
                    type: "ai",
                    text: "⚠️ Error connecting to AI server.",
                },
            ]);
        }

        setLoading(false);
    };

    // Allow user to hit Enter key to send message
    const handleKeyDown = (e) => {
        if (e.key === "Enter") {
            askAI();
        }
    };

    return (
        <div className="ai-page">

            {/* HEADER */}
            <div className="ai-header">
                <h2>🤖 AI Story Assistant</h2>
                <p>Chat + Voice + Smart Story Generator</p>
            </div>

            {/* CHAT DISPLAY */}
            <div className="chat-box">

                {chat.length === 0 && (
                    <div className="empty-state">
                        🎬 Ask me to generate stories, scripts, characters...
                    </div>
                )}

                {chat.map((msg, i) => (
                    <div key={i} className={`msg-wrapper ${msg.type}`}>
                        <div className={`msg ${msg.type}`}>
                            {msg.text}
                        </div>
                    </div>
                ))}

                {/* Animated Typing Indicator */}
                {loading && (
                    <div className="msg-wrapper ai">
                        <div className="msg ai typing">
                            AI is thinking<span className="dots">...</span>
                        </div>
                    </div>
                )}

                {/* Invisible element to auto-scroll to */}
                <div ref={chatEndRef} />
            </div>

            {/* USER INPUT AREA */}
            <div className="input-box">

                {/* VOICE BUTTON */}
                <button
                    onClick={startVoiceInput}
                    style={{
                        background: "#ff6b6b",
                    }}
                >
                    🎤
                </button>

                <input
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="Ask AI about stories..."
                />

                <button onClick={askAI} disabled={loading}>
                    {loading ? "..." : "Ask"}
                </button>

            </div>

        </div>
    );
}

/*
 * =====================================================================
 * SUMMARY OF AskAI.jsx
 * =====================================================================
 * Purpose: A ChatGPT-style interactive chatbot assistant customized for 
 *          storytelling, using a custom Python RAG (Retrieval-Augmented Generation) model.
 * 
 * Main Functionality: 
 * 1. Takes user input via text or microphone (Speech-to-Text).
 * 2. Fetches answers from the Python AI server (port 5001).
 * 3. Simulates a typing effect when displaying the answer for better UX.
 * 4. Automatically reads the AI's answer aloud using Text-to-Speech.
 * 
 * Connection: This is the ONLY component that communicates directly with the 
 *             custom Python `rag_server.py` microservice on port 5001.
 * =====================================================================
 */