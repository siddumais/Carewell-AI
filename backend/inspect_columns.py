import pandas as pd

try:
    df = pd.read_excel('../model_training/gym recommendation.xlsx')
    print("Columns:", df.columns.tolist())
    # Check if 'Equipment' is in columns
    if 'Equipment' in df.columns:
        print("Equipment column found!")
        print(df[['Recommendation', 'Equipment']].head().to_string())
    else:
        print("Equipment column NOT found.")
        print("Available columns:", df.columns.tolist())
except Exception as e:
    print(f"Error: {e}")
