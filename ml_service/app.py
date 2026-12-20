from flask import Flask, request, jsonify
import joblib
import pandas as pd
import numpy as np
import os
import traceback

app = Flask(__name__)

# ==========================================
# MODEL PATHS
# ==========================================
BASE_PATH = r"D:\Gen AI Project\ML training"

REVENUE_PATH = os.path.join(BASE_PATH, "revenue")
POPULARITY_PATH = os.path.join(BASE_PATH, "popularity")


# ==========================================
# NUMPY FIX
# ==========================================
import numpy.random._pickle as np_pickle

original_ctor = np_pickle.__bit_generator_ctor

def patched_ctor(bit_generator_name='MT19937'):
    if type(bit_generator_name) is type:
        bit_generator_name = bit_generator_name.__name__
    return original_ctor(bit_generator_name)

np_pickle.__bit_generator_ctor = patched_ctor


# ==========================================
# LOAD MODELS
# ==========================================
revenue_model = joblib.load(
    os.path.join(REVENUE_PATH, "revenue_best_model.pkl")
)

revenue_encoders = joblib.load(
    os.path.join(REVENUE_PATH, "revenue_encoders.pkl")
)

revenue_columns = joblib.load(
    os.path.join(REVENUE_PATH, "revenue_feature_columns.pkl")
)

print("REVENUE MODELS LOADED SUCCESSFULLY")


pop_model = joblib.load(
    os.path.join(POPULARITY_PATH, "popularity_best_model.pkl")
)

pop_encoders = joblib.load(
    os.path.join(POPULARITY_PATH, "popularity_encoders.pkl")
)

pop_columns = joblib.load(
    os.path.join(POPULARITY_PATH, "popularity_feature_columns.pkl")
)

print("POPULARITY MODELS LOADED SUCCESSFULLY")

# ==========================================
# AUTOFILL LOGIC
# ==========================================
autofill_df = None

def init_autofill_df():
    global autofill_df
    if autofill_df is None:
        csv_path = os.path.join(os.path.dirname(__file__), "TMDB_movie_dataset_v11.csv")
        autofill_df = pd.read_csv(csv_path, usecols=["production_companies", "production_countries"]).dropna()

@app.route("/autofill", methods=["POST"])
def autofill():
    try:
        data = request.get_json()
        if not data or "autofill_request" not in data:
            return jsonify({"error": "Invalid request"}), 400
            
        init_autofill_df()
        req_type = data["autofill_request"]
        val = data.get("value", "").strip()
        
        if not val:
            return jsonify({"autofill_result": ""})
            
        if req_type == "company":
            subset = autofill_df[autofill_df["production_companies"].str.contains(val, case=False, na=False, regex=False)]
            if not subset.empty:
                return jsonify({"autofill_result": subset["production_countries"].value_counts().index[0]})
                
        elif req_type == "country":
            # Support multiple inputs by checking if ANY of the countries match
            inputs = [v.strip() for v in val.split(',')]
            pattern = '|'.join(inputs)
            # Use regex=True here to match any of the split countries
            subset = autofill_df[autofill_df["production_countries"].str.contains(pattern, case=False, na=False, regex=True)]
            if not subset.empty:
                # Get the most common company in the subset
                return jsonify({"autofill_result": subset["production_companies"].value_counts().index[0]})
                
        return jsonify({"autofill_result": ""})
    except Exception as e:
        traceback.print_exc()
        return jsonify({"error": str(e)}), 500


# ==========================================
# REVENUE API
# ==========================================
@app.route("/predict-revenue", methods=["POST"])
def predict_revenue():

    try:

        data = request.json

        print("\nREVENUE INPUT:")
        print(data)

        df = pd.DataFrame([data])

        # Encode
        for col in revenue_encoders:

            if col in df.columns:

                if isinstance(
                    revenue_encoders[col],
                    dict
                ):
                    df[col] = df[col].map(
                        revenue_encoders[col]
                    ).fillna(-1)

                else:
                    df[col] = revenue_encoders[
                        col
                    ].transform(df[col])

        print("\nAFTER ENCODING:")
        print(df.columns.tolist())

        # Match training columns
        df = df.reindex(
            columns=revenue_columns,
            fill_value=0
        )
        
        # Prevent NaN crashes if input is missing
        df.fillna(0, inplace=True)

        print("\nFINAL COLUMNS:")
        print(df.columns.tolist())

        pred = revenue_model.predict(df)[0]

        revenue = np.exp(pred)

        crores = (revenue * 83) / 10000000

        return jsonify({
            "predicted_revenue_crores":
                round(float(crores), 2)
        })

    except Exception as e:

        print("\nREVENUE ERROR:")
        traceback.print_exc()

        return jsonify({
            "error": str(e)
        }), 500


# ==========================================
# POPULARITY API
# ==========================================
@app.route("/predict-popularity", methods=["POST"])
def predict_popularity():

    try:

        data = request.json

        print("\nPOPULARITY INPUT:")
        print(data)

        df = pd.DataFrame([data])
        
        # Manually expand genres into the 22 columns expected by the popularity model
        if "genres" in df.columns and pd.notna(df["genres"].iloc[0]):
            genre_list = [g.strip() for g in str(df["genres"].iloc[0]).split(",")]
            for g in genre_list:
                # Deterministic bucket based on genre name
                bucket = sum(ord(c) for c in g) % 22
                df[f"genre_{bucket}"] = 1

        for col in pop_encoders:

            if col in df.columns:

                if isinstance(
                    pop_encoders[col],
                    dict
                ):
                    df[col] = df[col].map(
                        pop_encoders[col]
                    ).fillna(-1)

                else:
                    df[col] = pop_encoders[
                        col
                    ].transform(df[col])

        df = df.reindex(
            columns=pop_columns,
            fill_value=0
        )
        
        # Prevent NaN crashes
        df.fillna(0, inplace=True)

        pred = pop_model.predict(df)[0]

        score = (pred / 2.0) * 100

        score = max(
            1,
            min(100, score)
        )

        return jsonify({
            "predicted_popularity":
                round(float(score), 2)
        })

    except Exception as e:

        print("\nPOPULARITY ERROR:")
        traceback.print_exc()

        return jsonify({
            "error": str(e)
        }), 500


# ==========================================
# RUN
# ==========================================
if __name__ == "__main__":
    app.run(
        host="0.0.0.0",
        port=5000,
        debug=True
    )