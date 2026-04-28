import pandas as pd
import joblib
import os
import warnings

warnings.filterwarnings("ignore")

try:
    # Paths
    base_dir = os.path.dirname(os.path.abspath(__file__))
    data_path = os.path.join(base_dir, '../model_training/gym recommendation.xlsx')
    model_path = os.path.join(base_dir, '../model_training/carewell_model.pkl')
    
    # Load Data
    print(f"Loading data from: {data_path}")
    df = pd.read_excel(data_path)
    lookup_df = df[['Recommendation', 'Exercises', 'Equipment']].drop_duplicates(subset=['Recommendation'])
    rec_keys = set(lookup_df['Recommendation'].astype(str).str.strip().tolist())
    print(f"Loaded {len(rec_keys)} unique recommendations from dataset.")
    
    # Load Model
    print(f"Loading model from: {model_path}")
    model = joblib.load(model_path)
    
    # Test Prediction
    # Construct a sample input matching app.py structure
    input_data = pd.DataFrame([{
        'Sex': 'Male',
        'Age': 25,
        'Height': 175,
        'Weight': 70,
        'Hypertension': 'No',
        'Diabetes': 'No',
        'BMI': 22.8,
        'Level': 'Beginner',
        'Fitness Goal': 'Weight Loss',
        'Fitness Type': 'Cardio'
    }])
    
    prediction = model.predict(input_data)[0]
    print(f"\nModel Prediction: '{prediction}'")
    
    # Check Match
    if prediction in rec_keys:
        print("SUCCESS: Prediction found in dataset keys.")
        # Find the specific row
        row = lookup_df[lookup_df['Recommendation'] == prediction].iloc[0]
        print(f"Mapped Equipment: '{row['Equipment']}'")
    else:
        print("FAILURE: Prediction NOT found in dataset keys.")
        print("Closest matches?")
        # Simple check
        for k in rec_keys:
            if prediction.lower() in k.lower() or k.lower() in prediction.lower():
                print(f"  - '{k}'")

except Exception as e:
    print(f"Error: {e}")
