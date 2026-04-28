"""
Updates pakistani_indian_nutrition.csv with 5 goal columns and retrains the model.
Goals: weight_loss, weight_gain, muscle_gain, general_health, stress_relief
"""
import pandas as pd
import numpy as np
from sklearn.preprocessing import StandardScaler
from sklearn.neighbors import NearestNeighbors
import joblib
import os

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
CSV_PATH = os.path.join(SCRIPT_DIR, 'pakistani_indian_nutrition.csv')

# ── 1. Load CSV ──────────────────────────────────────────────────────────────
df = pd.read_csv(CSV_PATH)
print(f"✅ Loaded {len(df)} food items")
print(f"   Existing columns: {list(df.columns)}")

# ── 2. Add missing goal columns ───────────────────────────────────────────────
# suitable_for_weight_loss already exists — keep it but ensure logic is right
# Weight Loss: low calorie (<300), high fiber (>=3), low fat (<10)
df['suitable_for_weight_loss'] = (
    (df['calories_per_serving'] < 300) &
    (df['fiber_g'] >= 3) &
    (df['fat_g'] < 10)
).astype(int)

# Weight Gain: high calorie (>=350), high carbs (>=40) OR high protein (>=20)
df['suitable_for_weight_gain'] = (
    (df['calories_per_serving'] >= 350) &
    ((df['carbs_g'] >= 40) | (df['protein_g'] >= 20))
).astype(int)

# Muscle Gain (already exists) — high protein (>=15), moderate calorie
df['suitable_for_muscle_gain'] = (
    (df['protein_g'] >= 15) &
    (df['calories_per_serving'] >= 200) &
    (df['calories_per_serving'] <= 600)
).astype(int)

# General Health: is_healthy=1, balanced macros, not extreme in any macro
df['suitable_for_general_health'] = (
    (df['is_healthy'] == 1) &
    (df['calories_per_serving'] >= 150) &
    (df['calories_per_serving'] <= 450) &
    (df['fiber_g'] >= 2)
).astype(int)

# Stress Relief: complex carbs + low fat + includes milk/banana/oat/nut based foods
# Nutritionally: moderate carbs (25-60g), low fat (<15g), high fiber or protein
stress_keywords = ['oat', 'banana', 'milk', 'almond', 'walnut', 'yogurt', 'dahi',
                   'lassi', 'spinach', 'palak', 'egg', 'chicken', 'fish', 'green',
                   'fruit', 'date', 'khajoor', 'haleem', 'lentil', 'dal', 'chana']
df['suitable_for_stress_relief'] = df.apply(
    lambda row: 1 if (
        (row['carbs_g'] >= 25 and row['carbs_g'] <= 60 and row['fat_g'] < 15) or
        any(kw in str(row['food_name']).lower() for kw in stress_keywords)
    ) else 0, axis=1
)

# ── 3. Ensure at least 10 items per goal (relax thresholds if needed) ─────────
goal_cols = ['suitable_for_weight_loss', 'suitable_for_weight_gain',
             'suitable_for_muscle_gain', 'suitable_for_general_health',
             'suitable_for_stress_relief']

for col in goal_cols:
    count = df[col].sum()
    print(f"   {col}: {count} foods")
    if count < 10:
        print(f"   ⚠️  Too few for {col}, relaxing threshold...")
        if col == 'suitable_for_weight_loss':
            df[col] = ((df['calories_per_serving'] < 350) & (df['fat_g'] < 15)).astype(int)
        elif col == 'suitable_for_weight_gain':
            df[col] = (df['calories_per_serving'] >= 300).astype(int)
        elif col == 'suitable_for_muscle_gain':
            df[col] = (df['protein_g'] >= 12).astype(int)
        elif col == 'suitable_for_general_health':
            df[col] = (df['is_healthy'] == 1).astype(int)
        elif col == 'suitable_for_stress_relief':
            df[col] = ((df['carbs_g'] >= 20) & (df['fat_g'] < 18)).astype(int)
        print(f"   ✅ After relaxing: {df[col].sum()} foods")

# ── 4. Save updated CSV ───────────────────────────────────────────────────────
# Keep only the needed columns in a clean order
final_cols = [
    'food_name', 'category', 'meal_time', 'calories_per_serving',
    'protein_g', 'carbs_g', 'fat_g', 'fiber_g', 'serving_size',
    'diet_type', 'region', 'is_healthy',
    'suitable_for_weight_loss', 'suitable_for_weight_gain',
    'suitable_for_muscle_gain', 'suitable_for_general_health',
    'suitable_for_stress_relief', 'suitable_for_diabetes', 'suitable_for_hypertension'
]
# Only include columns that exist
final_cols = [c for c in final_cols if c in df.columns]
df = df[final_cols]
df.to_csv(CSV_PATH, index=False)
print(f"\n✅ Updated CSV saved with columns: {final_cols}")

# ── 5. Retrain Model ──────────────────────────────────────────────────────────
print("\n🏋️  Retraining KNN model...")
feature_cols = ['calories_per_serving', 'protein_g', 'carbs_g', 'fat_g', 'fiber_g']
scaler = StandardScaler()
X_scaled = scaler.fit_transform(df[feature_cols])

knn_model = NearestNeighbors(n_neighbors=5, metric='euclidean')
knn_model.fit(X_scaled)

joblib.dump(knn_model, os.path.join(SCRIPT_DIR, 'nutrition_knn_model.pkl'))
joblib.dump(scaler, os.path.join(SCRIPT_DIR, 'nutrition_scaler.pkl'))
joblib.dump(df.to_dict('records'), os.path.join(SCRIPT_DIR, 'nutrition_data.pkl'))

meta = {
    'categories': df['category'].unique().tolist(),
    'meal_times': df['meal_time'].unique().tolist(),
    'diet_types': df['diet_type'].unique().tolist(),
    'regions': df['region'].unique().tolist(),
    'total_foods': len(df),
    'goals': ['weight_loss', 'weight_gain', 'muscle_gain', 'general_health', 'stress_relief'],
}
joblib.dump(meta, os.path.join(SCRIPT_DIR, 'nutrition_metadata.pkl'))
print("✅ Models saved!")

# ── 6. Test all 5 goals ───────────────────────────────────────────────────────
def calculate_daily_calories(weight, height, age, gender, activity_level, goal):
    if gender.lower() in ['male', 'm']:
        bmr = 10 * weight + 6.25 * height - 5 * age + 5
    else:
        bmr = 10 * weight + 6.25 * height - 5 * age - 161
    multipliers = {'sedentary': 1.2, 'light': 1.375, 'moderate': 1.55, 'active': 1.725}
    tdee = bmr * multipliers.get(activity_level.lower(), 1.55)
    g = goal.lower()
    if 'loss' in g:       return int(tdee - 500)
    elif 'gain' in g:     return int(tdee + 300)
    elif 'muscle' in g:   return int(tdee + 200)
    else:                 return int(tdee)

def get_goal_filter(goal):
    g = goal.lower().replace(' ', '_')
    mapping = {
        'weight_loss':    'suitable_for_weight_loss',
        'lose_weight':    'suitable_for_weight_loss',
        'weight_gain':    'suitable_for_weight_gain',
        'gain_weight':    'suitable_for_weight_gain',
        'muscle_gain':    'suitable_for_muscle_gain',
        'build_muscle':   'suitable_for_muscle_gain',
        'general_health': 'suitable_for_general_health',
        'stress_relief':  'suitable_for_stress_relief',
    }
    for key, col in mapping.items():
        if key in g:
            return col
    return 'suitable_for_general_health'

print("\n🧪 Testing all 5 goals:")
goals_to_test = ['Weight Loss', 'Weight Gain', 'Muscle Gain', 'General Health', 'Stress Relief']
for goal in goals_to_test:
    cals = calculate_daily_calories(70, 175, 25, 'male', 'moderate', goal)
    col = get_goal_filter(goal)
    pool = df[df[col] == 1]
    if len(pool) == 0:
        pool = df[df['is_healthy'] == 1]
    # Sample one food per meal time
    samples = []
    for mt in ['Breakfast', 'Lunch', 'Snack', 'Dinner']:
        mt_pool = pool[pool['meal_time'].str.contains(mt, case=False, na=False)]
        if len(mt_pool) == 0:
            mt_pool = pool
        food = mt_pool.sample(1).iloc[0]
        samples.append(f"{mt}: {food['food_name']} ({int(food['calories_per_serving'])} kcal)")
    print(f"\n  [{goal}] → Target: {cals} kcal | Filter: {col} ({len(pool)} foods)")
    for s in samples:
        print(f"    {s}")

print("\n✅ All done! Model ready for all 5 primary goals.")
