"""
CareWell AI — Pakistani/Indian Nutrition Recommendation Model
Uses content-based filtering + rule-based calorie targeting.
"""
import pandas as pd
import numpy as np
from sklearn.preprocessing import StandardScaler
from sklearn.neighbors import NearestNeighbors
import joblib
import os

# 1. Load Dataset
print("📦 Loading Pakistani/Indian nutrition dataset...")
SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
df = pd.read_csv(os.path.join(SCRIPT_DIR, 'pakistani_indian_nutrition.csv'))
print(f"✅ Loaded {len(df)} food items")

# 2. Build Feature Matrix for Content-Based Filtering
feature_cols = ['calories_per_serving', 'protein_g', 'carbs_g', 'fat_g', 'fiber_g']
scaler = StandardScaler()
X_scaled = scaler.fit_transform(df[feature_cols])

# 3. Train KNN Model for food similarity
knn_model = NearestNeighbors(n_neighbors=5, metric='euclidean')
knn_model.fit(X_scaled)

# 4. Calorie Calculator
def calculate_daily_calories(weight, height, age, gender, activity_level, goal):
    """Mifflin-St Jeor Equation"""
    if gender.lower() in ['male', 'm']:
        bmr = 10 * weight + 6.25 * height - 5 * age + 5
    else:
        bmr = 10 * weight + 6.25 * height - 5 * age - 161

    activity_multipliers = {
        'sedentary': 1.2, 'light': 1.375, 'moderate': 1.55,
        'active': 1.725, 'very_active': 1.9
    }
    tdee = bmr * activity_multipliers.get(activity_level.lower(), 1.55)

    goal_lower = goal.lower()
    if 'loss' in goal_lower or 'lose' in goal_lower:
        return int(tdee - 500)  # Calorie deficit
    elif 'gain' in goal_lower or 'muscle' in goal_lower or 'bulk' in goal_lower:
        return int(tdee + 300)  # Calorie surplus
    else:
        return int(tdee)  # Maintenance


# 5. Meal Plan Generator
def generate_meal_plan(daily_calories, goal, diet_type='any', conditions=None):
    """
    Generate a full day meal plan based on calorie target and user preferences.
    """
    if conditions is None:
        conditions = []

    # Filter dataset based on diet preference
    filtered_df = df.copy()
    if diet_type.lower() == 'veg':
        filtered_df = filtered_df[filtered_df['diet_type'] == 'veg']
    elif diet_type.lower() == 'non-veg':
        pass  # Include all

    # Filter for medical conditions
    if 'diabetes' in [c.lower() for c in conditions]:
        filtered_df = filtered_df[filtered_df['suitable_for_diabetes'] == 1]
    if 'hypertension' in [c.lower() for c in conditions]:
        filtered_df = filtered_df[filtered_df['suitable_for_hypertension'] == 1]

    # Goal-based filtering (all 5 primary goals)
    goal_lower = goal.lower().replace(' ', '_')
    if 'loss' in goal_lower or 'lose' in goal_lower:
        filtered_df = filtered_df[filtered_df['suitable_for_weight_loss'] == 1]
    elif 'muscle' in goal_lower or 'build' in goal_lower:
        filtered_df = filtered_df[filtered_df['suitable_for_muscle_gain'] == 1]
    elif 'weight_gain' in goal_lower or 'gain_weight' in goal_lower:
        filtered_df = filtered_df[filtered_df['suitable_for_weight_gain'] == 1]
    elif 'stress' in goal_lower:
        filtered_df = filtered_df[filtered_df['suitable_for_stress_relief'] == 1]
    elif 'general' in goal_lower or 'health' in goal_lower:
        filtered_df = filtered_df[filtered_df['suitable_for_general_health'] == 1]

    # If too few items after filtering, relax to healthy items
    if len(filtered_df) < 15:
        filtered_df = df[df['is_healthy'] == 1]
        if diet_type.lower() == 'veg':
            filtered_df = filtered_df[filtered_df['diet_type'] == 'veg']

    # Calorie distribution: Breakfast 25%, Lunch 35%, Snack 10%, Dinner 30%
    cal_dist = {
        'Breakfast': 0.25,
        'Lunch': 0.35,
        'Snack': 0.10,
        'Dinner': 0.30,
    }

    meal_plan = []
    total_cals = 0
    total_protein = 0
    total_carbs = 0
    total_fat = 0

    for meal_time, fraction in cal_dist.items():
        target_cal = daily_calories * fraction

        # Filter by meal time
        meal_options = filtered_df[
            (filtered_df['meal_time'].str.contains(meal_time, case=False, na=False)) |
            (filtered_df['meal_time'].str.contains('Any', case=False, na=False))
        ]

        if len(meal_options) < 3:
            meal_options = filtered_df  # Fallback

        # Find food closest to target calories using KNN approach
        target_features = scaler.transform([[target_cal, target_cal * 0.3 / 4, target_cal * 0.45 / 4, target_cal * 0.25 / 9, 3]])
        meal_features = scaler.transform(meal_options[feature_cols].values)

        temp_knn = NearestNeighbors(n_neighbors=min(5, len(meal_options)), metric='euclidean')
        temp_knn.fit(meal_features)
        distances, indices = temp_knn.kneighbors(target_features)

        # Pick a random one from top 5 for variety
        chosen_idx = np.random.choice(indices[0][:min(3, len(indices[0]))])
        food = meal_options.iloc[chosen_idx]

        meal_plan.append({
            'meal_type': meal_time,
            'food_name': food['food_name'],
            'category': food['category'],
            'calories': int(food['calories_per_serving']),
            'protein_g': float(food['protein_g']),
            'carbs_g': float(food['carbs_g']),
            'fat_g': float(food['fat_g']),
            'fiber_g': float(food['fiber_g']),
            'serving_size': food['serving_size'],
            'diet_type': food['diet_type'],
            'region': food['region'],
        })

        total_cals += food['calories_per_serving']
        total_protein += food['protein_g']
        total_carbs += food['carbs_g']
        total_fat += food['fat_g']

    return {
        'meals': meal_plan,
        'totals': {
            'calories': int(total_cals),
            'protein_g': round(total_protein, 1),
            'carbs_g': round(total_carbs, 1),
            'fat_g': round(total_fat, 1),
        },
        'daily_target': daily_calories,
    }


# 6. Save models and data
print("💾 Saving nutrition model artifacts...")
joblib.dump(knn_model, os.path.join(SCRIPT_DIR, 'nutrition_knn_model.pkl'))
joblib.dump(scaler, os.path.join(SCRIPT_DIR, 'nutrition_scaler.pkl'))
joblib.dump(df.to_dict('records'), os.path.join(SCRIPT_DIR, 'nutrition_data.pkl'))

# Save metadata
meta = {
    'categories': df['category'].unique().tolist(),
    'meal_times': df['meal_time'].unique().tolist(),
    'diet_types': df['diet_type'].unique().tolist(),
    'regions': df['region'].unique().tolist(),
    'total_foods': len(df),
}
joblib.dump(meta, os.path.join(SCRIPT_DIR, 'nutrition_metadata.pkl'))

print(f"✅ Nutrition model trained on {len(df)} food items")
print(f"📊 Categories: {meta['categories']}")
print(f"🌍 Regions: {meta['regions']}")

# 7. Test
print("\n🧪 Running test meal plan generation...")
test_cals = calculate_daily_calories(weight=70, height=175, age=25, gender='male', activity_level='moderate', goal='Weight Loss')
print(f"Target calories for test user: {test_cals}")

test_plan = generate_meal_plan(test_cals, goal='Weight Loss', diet_type='any', conditions=[])
for meal in test_plan['meals']:
    print(f"  {meal['meal_type']}: {meal['food_name']} ({meal['calories']} kcal)")
print(f"  Total: {test_plan['totals']['calories']} kcal / Target: {test_cals} kcal")
print("\n✅ Nutrition model ready!")
