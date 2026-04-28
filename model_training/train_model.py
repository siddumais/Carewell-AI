import pandas as pd
import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline
from sklearn.ensemble import RandomForestClassifier
import joblib

# 1. Load Data
print("Loading dataset...")
df = pd.read_excel('gym recommendation.xlsx')

# 2. Define Features and Target
# Input features based on user profile
X = df[['Sex', 'Age', 'Height', 'Weight', 'Hypertension', 'Diabetes', 'BMI', 'Level', 'Fitness Goal', 'Fitness Type']]
# Target variable - we want to recommend a plan
y = df['Recommendation']

# 3. Preprocessing
# Categorical columns need encoding
categorical_features = ['Sex', 'Hypertension', 'Diabetes', 'Level', 'Fitness Goal', 'Fitness Type']
# Numerical columns need scaling
numerical_features = ['Age', 'Height', 'Weight', 'BMI']

preprocessor = ColumnTransformer(
    transformers=[
        ('num', StandardScaler(), numerical_features),
        ('cat', OneHotEncoder(handle_unknown='ignore'), categorical_features)
    ])

# 4. Define Model
model = Pipeline(steps=[
    ('preprocessor', preprocessor),
    ('classifier', RandomForestClassifier(n_estimators=100, random_state=42))
])

# 5. Train Model
print("Training model...")
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
model.fit(X_train, y_train)

# 6. Evaluate
score = model.score(X_test, y_test)
print(f"Model Accuracy: {score:.2f}")

# 7. Save Model
print("Saving model...")
joblib.dump(model, 'carewell_model.pkl')
print("Model saved as carewell_model.pkl")

# Save unique values for frontend dropdowns (optional but helpful)
meta_data = {
    'fitness_goals': df['Fitness Goal'].unique().tolist(),
    'fitness_types': df['Fitness Type'].unique().tolist(),
    'levels': df['Level'].unique().tolist()
}
joblib.dump(meta_data, 'model_metadata.pkl')
