import { useState } from "react";
import axios from "axios";
import "./FilmDecision.css";

// Backend URL
const BACKEND_URL = "http://localhost:8080";

export default function FilmDecision() {

    // Form input state
    const [form, setForm] = useState({});

    // Prediction result state
    const [result, setResult] = useState(null);

    // Loading state
    const [loading, setLoading] = useState(false);

    // Handle input changes
    const handleChange = (e) => {
        setForm({
            ...form,
            [e.target.name]: e.target.value,
        });
    };

    // Classify popularity score
    const classifyPopularity = (score) => {

        if (score >= 80) {
            return {
                label: "🔥 Blockbuster",
                color: "#22c55e"
            };
        }

        if (score >= 60) {
            return {
                label: "⭐ Hit",
                color: "#3b82f6"
            };
        }

        if (score >= 40) {
            return {
                label: "⚠️ Average",
                color: "#facc15"
            };
        }

        return {
            label: "❌ Flop",
            color: "#ef4444"
        };
    };

    // Handle bidirectional autofill
    const handleAutofill = async (type, value) => {
        if (!value || !value.trim()) return;
        
        try {
            const res = await axios.post(`${BACKEND_URL}/api/predict-revenue`, {
                autofill_request: type,
                value: value.trim()
            });
            
            if (res.data && res.data.autofill_result) {
                if (type === "company" && !form.production_countries) {
                    setForm(prev => ({ ...prev, production_countries: res.data.autofill_result }));
                } else if (type === "country" && !form.production_companies) {
                    setForm(prev => ({ ...prev, production_companies: res.data.autofill_result }));
                }
            }
        } catch (err) {
            console.error("Autofill error:", err);
        }
    };

    // Submit prediction
    const handleSubmit = async () => {

        setLoading(true);
        setResult(null);

        try {

            // Parse Release Date
            let releaseYear = 0, releaseMonth = 0, releaseDay = 0, releaseWeekday = 0;
            if (form.release_date) {
                const date = new Date(form.release_date);
                releaseYear = date.getFullYear();
                releaseMonth = date.getMonth() + 1;
                releaseDay = date.getDate();
                releaseWeekday = date.getDay();
            }

            // Convert numeric values
            const numericForm = {
                ...form,
                budget: Number(form.budget || 0),
                runtime: Number(form.runtime || 0),
                adult: Number(form.adult || 0),
                release_year: releaseYear,
                release_month: releaseMonth,
                release_day: releaseDay,
                release_weekday: releaseWeekday
            };

            // ===============================
            // STEP 1: REVENUE PREDICTION
            // ===============================
            const revRes = await axios.post(
                `${BACKEND_URL}/api/predict-revenue`,
                numericForm
            );

            console.log("Revenue Response:", revRes.data);

            // Revenue error
            if (revRes.data.error) {
                setResult({
                    error: "Revenue Error: " + revRes.data.error
                });
                return;
            }

            const revenueCrores =
                revRes.data.predicted_revenue_crores;

            // Convert Crores → USD
            const revenueUSD =
                (revenueCrores * 10000000) / 83;

            // ===============================
            // STEP 2: POPULARITY PREDICTION
            // ===============================
            const popRes = await axios.post(
                `${BACKEND_URL}/api/predict-popularity`,
                {
                    ...numericForm,
                    revenue: revenueUSD
                }
            );

            console.log("Popularity Response:", popRes.data);

            // Popularity error
            if (popRes.data.error) {
                setResult({
                    error:
                        "Popularity Error: " +
                        popRes.data.error
                });
                return;
            }

            const popularity =
                popRes.data.predicted_popularity;

            const classification =
                classifyPopularity(popularity);

            // Final result
            setResult({
                revenue: `₹ ${revenueCrores} Crores`,
                popularity: popularity,
                label: classification.label,
                color: classification.color
            });

        } catch (error) {

            console.error(
                "Prediction Error:",
                error.response?.data || error
            );

            setResult({
                error:
                    error.response?.data?.error ||
                    "Prediction failed (Server Error)"
            });

        } finally {

            // Always stop loading
            setLoading(false);

        }
    };

    return (
        <div className="film-container">

            <div className="film-glass">

                <h1 className="film-title">
                    🎬 Film Decision AI
                </h1>

                {/* Input Fields */}
                <div className="film-grid">

                    <input
                        name="budget"
                        placeholder="Budget"
                        onChange={handleChange}
                    />

                    <input
                        name="runtime"
                        placeholder="Runtime (minutes)"
                        onChange={handleChange}
                    />

                    <input
                        name="adult"
                        placeholder="Adult (0/1)"
                        onChange={handleChange}
                    />

                    <input
                        name="original_language"
                        placeholder="Original Language"
                        onChange={handleChange}
                    />

                    <input
                        name="spoken_languages"
                        placeholder="Spoken Languages"
                        onChange={handleChange}
                    />

                    <input
                        name="release_date"
                        type="date"
                        onChange={handleChange}
                    />

                    <input
                        name="genres"
                        placeholder="Genres"
                        onChange={handleChange}
                    />

                    <input
                        name="production_companies"
                        placeholder="Production Companies"
                        value={form.production_companies || ""}
                        onChange={handleChange}
                        onBlur={(e) => handleAutofill("company", e.target.value)}
                    />

                    <input
                        name="production_countries"
                        placeholder="Production Countries"
                        value={form.production_countries || ""}
                        onChange={handleChange}
                        onBlur={(e) => handleAutofill("country", e.target.value)}
                    />

                </div>

                {/* Submit Button */}
                <button
                    className="film-btn"
                    onClick={handleSubmit}
                    disabled={loading}
                >
                    {
                        loading
                            ? "Analyzing Movie..."
                            : "🚀 Predict Success"
                    }
                </button>

                {/* Success Results */}
                {result && !result.error && (

                    <div className="film-results">

                        <div className="film-card">
                            <h4>💰 Revenue</h4>
                            <h2 className="green">
                                {result.revenue}
                            </h2>
                        </div>

                        <div className="film-card">
                            <h4>📊 Popularity</h4>
                            <h2 className="blue">
                                {result.popularity}
                            </h2>
                        </div>

                        <div className="film-card">
                            <h4>🎯 Verdict</h4>
                            <h2
                                style={{
                                    color: result.color
                                }}
                            >
                                {result.label}
                            </h2>
                        </div>

                    </div>

                )}

                {/* Error Result */}
                {result && result.error && (

                    <h3 className="film-error">
                        {result.error}
                    </h3>

                )}

            </div>

        </div>
    );
}