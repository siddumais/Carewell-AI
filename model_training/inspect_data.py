import pandas as pd

try:
    df = pd.read_excel('gym recommendation.xlsx')
    print("Columns:", df.columns.tolist())
    print("\nFirst 5 rows:")
    print(df.head().to_string())
    print("\nData Info:")
    print(df.info())
except Exception as e:
    print(f"Error reading file: {e}")
