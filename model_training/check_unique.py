import pandas as pd

df = pd.read_excel('gym recommendation.xlsx')
print("Unique Recommendations:", df['Recommendation'].nunique())
print("Sample Recommendations:", df['Recommendation'].head(10).tolist())
print("\nUnique Exercises:", df['Exercises'].nunique())
print("Sample Exercises:", df['Exercises'].head(10).tolist())
