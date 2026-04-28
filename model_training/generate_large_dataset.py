"""
Generates a large (~2000 row) Pakistani/Indian food nutrition dataset
covering all 5 primary goals with rich variety.
"""
import pandas as pd
import numpy as np
import os

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))

# ─────────────────────────────────────────────────────────────────────────────
# BASE FOOD DATA — hand-crafted authentic Pakistani/Indian foods
# Format: (food_name, category, meal_time, calories, protein, carbs, fat, fiber,
#          serving_size, diet_type, region, is_healthy)
# ─────────────────────────────────────────────────────────────────────────────

BASE_FOODS = [
    # ── EGGS & HIGH PROTEIN (Weight Loss + Muscle) ───────────────────────────
    ("Boiled Eggs (2)", "Eggs & Dairy", "Breakfast", 155, 13, 1, 11, 0, "2 eggs", "non-veg", "Both", 1),
    ("Scrambled Eggs", "Eggs & Dairy", "Breakfast", 180, 14, 2, 13, 0, "2 eggs", "non-veg", "Both", 1),
    ("Egg White Omelette", "Eggs & Dairy", "Breakfast", 100, 18, 2, 2, 0, "3 whites", "non-veg", "Both", 1),
    ("Egg Bhurji", "Eggs & Dairy", "Breakfast", 210, 15, 6, 14, 1, "2 eggs", "non-veg", "Pakistani", 1),
    ("Egg Bhurji with Chapati", "Eggs & Dairy", "Breakfast", 340, 18, 32, 16, 3, "1 serving", "non-veg", "Pakistani", 1),
    ("Masala Omelette", "Eggs & Dairy", "Breakfast", 220, 14, 5, 16, 1, "2 eggs", "non-veg", "Both", 1),
    ("Poached Eggs on Toast", "Eggs & Dairy", "Breakfast", 200, 15, 18, 8, 2, "2 eggs + toast", "non-veg", "Both", 1),
    ("Egg Paratha", "Bread & Roti", "Breakfast", 380, 16, 42, 18, 3, "1 paratha", "non-veg", "Pakistani", 0),
    ("Anda Curry", "Curries", "Lunch", 270, 14, 10, 20, 2, "2 eggs curry", "non-veg", "Both", 1),
    ("Egg Fried Rice", "Rice Dishes", "Lunch", 380, 14, 55, 12, 2, "1 plate", "non-veg", "Both", 0),

    # ── CHICKEN (Muscle Gain + Weight Loss) ──────────────────────────────────
    ("Grilled Chicken Breast", "Chicken", "Lunch", 165, 31, 0, 4, 0, "150g", "non-veg", "Both", 1),
    ("Boiled Chicken", "Chicken", "Lunch", 150, 28, 0, 4, 0, "150g", "non-veg", "Both", 1),
    ("Chicken Tikka", "Chicken", "Dinner", 220, 30, 5, 9, 1, "4 pieces", "non-veg", "Pakistani", 1),
    ("Chicken Seekh Kebab", "Chicken", "Dinner", 240, 28, 6, 12, 1, "3 pieces", "non-veg", "Pakistani", 1),
    ("Chicken Karahi", "Curries", "Dinner", 320, 28, 8, 20, 2, "1 serving", "non-veg", "Pakistani", 1),
    ("Chicken Jalfrezi", "Curries", "Dinner", 280, 26, 12, 15, 3, "1 serving", "non-veg", "Both", 1),
    ("Chicken Biryani", "Rice Dishes", "Lunch", 400, 25, 50, 12, 2, "1 plate", "non-veg", "Pakistani", 1),
    ("Chicken Pulao", "Rice Dishes", "Lunch", 360, 22, 48, 10, 2, "1 plate", "non-veg", "Pakistani", 1),
    ("Chicken Saag", "Curries", "Dinner", 260, 25, 8, 15, 4, "1 bowl", "non-veg", "Pakistani", 1),
    ("Chicken Korma", "Curries", "Dinner", 380, 26, 12, 26, 2, "1 serving", "non-veg", "Both", 0),
    ("Chicken Soup", "Soups", "Dinner", 120, 18, 6, 3, 1, "1 bowl", "non-veg", "Both", 1),
    ("Chicken Shami Kebab", "Chicken", "Snack", 180, 16, 10, 9, 2, "2 pieces", "non-veg", "Pakistani", 1),
    ("Chicken Boti", "Chicken", "Dinner", 200, 28, 2, 9, 0, "4 pieces", "non-veg", "Pakistani", 1),
    ("Chicken Chargha", "Chicken", "Dinner", 420, 40, 8, 26, 1, "0.5 chicken", "non-veg", "Pakistani", 0),
    ("Murgh Cholay", "Curries", "Lunch", 350, 28, 30, 14, 6, "1 serving", "non-veg", "Pakistani", 1),
    ("Chicken Handi", "Curries", "Dinner", 340, 27, 10, 22, 2, "1 serving", "non-veg", "Pakistani", 0),
    ("BBQ Chicken", "Chicken", "Dinner", 250, 30, 3, 13, 0, "150g", "non-veg", "Both", 1),
    ("Chicken Chapli Kebab", "Chicken", "Dinner", 280, 24, 8, 18, 2, "2 pieces", "non-veg", "Pakistani", 0),
    ("Chicken Makhni", "Curries", "Dinner", 360, 24, 14, 24, 2, "1 serving", "non-veg", "Both", 0),
    ("Tandoori Chicken", "Chicken", "Dinner", 230, 32, 4, 9, 1, "2 pieces", "non-veg", "Both", 1),

    # ── FISH & SEAFOOD (Weight Loss + Stress Relief) ──────────────────────────
    ("Grilled Fish", "Fish", "Dinner", 180, 30, 0, 6, 0, "150g", "non-veg", "Both", 1),
    ("Tawa Fish", "Fish", "Dinner", 240, 28, 5, 12, 1, "150g", "non-veg", "Pakistani", 1),
    ("Fish Curry", "Fish", "Dinner", 260, 26, 8, 14, 2, "1 bowl", "non-veg", "Both", 1),
    ("Fish Biryani", "Rice Dishes", "Lunch", 380, 24, 48, 10, 2, "1 plate", "non-veg", "Pakistani", 1),
    ("Steamed Fish", "Fish", "Dinner", 150, 28, 0, 4, 0, "150g", "non-veg", "Both", 1),
    ("Fish Tikka", "Fish", "Dinner", 200, 26, 4, 9, 1, "3 pieces", "non-veg", "Both", 1),
    ("Prawn Curry", "Fish", "Dinner", 240, 22, 10, 14, 2, "1 bowl", "non-veg", "Both", 1),
    ("Grilled Prawns", "Fish", "Dinner", 150, 24, 2, 5, 0, "10 prawns", "non-veg", "Both", 1),
    ("Rohu Fish Fry", "Fish", "Dinner", 280, 26, 6, 16, 1, "150g", "non-veg", "Pakistani", 1),
    ("Singhara Fish Curry", "Fish", "Dinner", 250, 24, 8, 14, 2, "1 bowl", "non-veg", "Pakistani", 1),

    # ── MUTTON / BEEF (Weight Gain + Muscle) ─────────────────────────────────
    ("Mutton Karahi", "Curries", "Dinner", 420, 30, 6, 32, 1, "1 serving", "non-veg", "Pakistani", 0),
    ("Beef Nihari", "Curries", "Breakfast", 480, 34, 14, 34, 2, "1 bowl", "non-veg", "Pakistani", 0),
    ("Mutton Biryani", "Rice Dishes", "Lunch", 480, 28, 50, 22, 2, "1 plate", "non-veg", "Pakistani", 0),
    ("Beef Biryani", "Rice Dishes", "Lunch", 460, 26, 50, 20, 2, "1 plate", "non-veg", "Pakistani", 0),
    ("Haleem", "Stews", "Lunch", 380, 28, 30, 16, 5, "1 bowl", "non-veg", "Pakistani", 1),
    ("Beef Karahi", "Curries", "Dinner", 440, 32, 6, 34, 1, "1 serving", "non-veg", "Pakistani", 0),
    ("Mutton Pulao", "Rice Dishes", "Lunch", 440, 26, 48, 18, 2, "1 plate", "non-veg", "Pakistani", 0),
    ("Seekh Kebab", "Meat", "Dinner", 280, 24, 8, 18, 2, "3 pieces", "non-veg", "Pakistani", 0),
    ("Beef Kofta Curry", "Curries", "Dinner", 360, 26, 12, 24, 2, "1 bowl", "non-veg", "Pakistani", 0),
    ("Paya Soup", "Soups", "Breakfast", 320, 24, 10, 22, 1, "1 bowl", "non-veg", "Pakistani", 0),
    ("Lamb Chops", "Meat", "Dinner", 350, 28, 0, 26, 0, "3 pieces", "non-veg", "Both", 0),
    ("Mutton Rogan Josh", "Curries", "Dinner", 400, 28, 10, 28, 2, "1 serving", "non-veg", "Both", 0),
    ("Achar Gosht", "Curries", "Dinner", 350, 28, 8, 24, 2, "1 serving", "non-veg", "Pakistani", 0),
    ("Beef Chapli Kebab", "Meat", "Dinner", 320, 26, 10, 22, 2, "2 pieces", "non-veg", "Pakistani", 0),
    ("Shami Kebab", "Meat", "Snack", 200, 16, 12, 11, 3, "2 pieces", "non-veg", "Pakistani", 1),

    # ── DALS & LENTILS (Weight Loss + General Health + Stress Relief) ─────────
    ("Daal Mash", "Dals", "Dinner", 200, 12, 28, 5, 8, "1 bowl", "veg", "Pakistani", 1),
    ("Daal Chawal", "Rice Dishes", "Lunch", 350, 14, 58, 6, 8, "1 plate", "veg", "Pakistani", 1),
    ("Daal Chana", "Dals", "Lunch", 230, 14, 36, 4, 10, "1 bowl", "veg", "Pakistani", 1),
    ("Daal Moong", "Dals", "Dinner", 170, 12, 22, 3, 8, "1 bowl", "veg", "Both", 1),
    ("Daal Masoor", "Dals", "Dinner", 180, 13, 24, 3, 9, "1 bowl", "veg", "Both", 1),
    ("Daal Tarka", "Dals", "Dinner", 210, 12, 28, 6, 8, "1 bowl", "veg", "Both", 1),
    ("Daal Soup", "Soups", "Dinner", 140, 10, 18, 2, 7, "1 bowl", "veg", "Both", 1),
    ("Chana Masala", "Dals", "Lunch", 270, 14, 40, 6, 12, "1 bowl", "veg", "Both", 1),
    ("Rajma Chawal", "Rice Dishes", "Lunch", 400, 16, 64, 6, 14, "1 plate", "veg", "Indian", 1),
    ("Rajma", "Dals", "Lunch", 220, 14, 34, 4, 12, "1 bowl", "veg", "Indian", 1),
    ("Chole Bhature", "Street Food", "Breakfast", 550, 16, 72, 20, 10, "1 plate", "veg", "Indian", 0),
    ("Chole Kulche", "Street Food", "Lunch", 480, 14, 70, 14, 10, "1 plate", "veg", "Indian", 0),
    ("Masoor Soup", "Soups", "Dinner", 130, 10, 16, 2, 6, "1 bowl", "veg", "Both", 1),
    ("Moong Dal Soup", "Soups", "Dinner", 120, 9, 16, 1, 6, "1 bowl", "veg", "Both", 1),
    ("Chana Chaat", "Street Food", "Snack", 180, 9, 28, 4, 8, "1 bowl", "veg", "Both", 1),
    ("Murgh Cholay", "Curries", "Lunch", 350, 28, 30, 14, 6, "1 serving", "non-veg", "Pakistani", 1),
    ("Aloo Chana", "Curries", "Lunch", 260, 10, 40, 6, 8, "1 bowl", "veg", "Pakistani", 1),
    ("Saag Dal", "Dals", "Dinner", 190, 12, 24, 5, 9, "1 bowl", "veg", "Both", 1),

    # ── VEGETABLES & SALADS (Weight Loss) ────────────────────────────────────
    ("Palak (Spinach Curry)", "Vegetables", "Dinner", 130, 6, 14, 6, 5, "1 bowl", "veg", "Both", 1),
    ("Bhindi (Okra)", "Vegetables", "Lunch", 100, 3, 14, 4, 4, "1 bowl", "veg", "Both", 1),
    ("Aloo Palak", "Vegetables", "Dinner", 180, 5, 26, 7, 5, "1 bowl", "veg", "Both", 1),
    ("Mixed Vegetable Curry", "Vegetables", "Dinner", 150, 4, 20, 6, 5, "1 bowl", "veg", "Both", 1),
    ("Gajar Matar", "Vegetables", "Lunch", 130, 4, 18, 4, 5, "1 bowl", "veg", "Both", 1),
    ("Tinda Curry", "Vegetables", "Dinner", 110, 3, 14, 4, 4, "1 bowl", "veg", "Pakistani", 1),
    ("Aloo Gobi", "Vegetables", "Lunch", 160, 4, 22, 6, 5, "1 bowl", "veg", "Both", 1),
    ("Karela (Bitter Gourd)", "Vegetables", "Dinner", 90, 3, 12, 3, 4, "1 bowl", "veg", "Both", 1),
    ("Baingan Bharta", "Vegetables", "Dinner", 140, 3, 18, 6, 5, "1 bowl", "veg", "Both", 1),
    ("Lauki (Bottle Gourd)", "Vegetables", "Dinner", 80, 2, 12, 2, 3, "1 bowl", "veg", "Both", 1),
    ("Mushroom Matar", "Vegetables", "Lunch", 160, 6, 18, 7, 4, "1 bowl", "veg", "Both", 1),
    ("Paneer Bhurji", "Paneer", "Breakfast", 260, 18, 8, 18, 2, "1 serving", "veg", "Indian", 1),
    ("Grilled Paneer", "Paneer", "Dinner", 240, 16, 6, 18, 1, "100g", "veg", "Indian", 1),
    ("Palak Paneer", "Paneer", "Dinner", 280, 16, 12, 20, 4, "1 bowl", "veg", "Indian", 1),
    ("Matar Paneer", "Paneer", "Dinner", 300, 14, 20, 18, 5, "1 bowl", "veg", "Indian", 1),
    ("Paneer Tikka", "Paneer", "Snack", 220, 14, 8, 16, 2, "4 pieces", "veg", "Indian", 1),
    ("Shahi Paneer", "Paneer", "Dinner", 360, 14, 18, 28, 2, "1 bowl", "veg", "Indian", 0),
    ("Tofu Bhurji", "Tofu", "Breakfast", 160, 14, 6, 10, 2, "1 serving", "veg", "Indian", 1),
    ("Greek Salad", "Salads", "Lunch", 120, 4, 10, 8, 3, "1 bowl", "veg", "Both", 1),
    ("Raita (Cucumber)", "Salads", "Lunch", 70, 4, 8, 2, 1, "1 bowl", "veg", "Both", 1),
    ("Kachumber Salad", "Salads", "Lunch", 60, 2, 10, 1, 3, "1 bowl", "veg", "Both", 1),
    ("Onion Tomato Salad", "Salads", "Lunch", 50, 1, 8, 1, 2, "1 bowl", "veg", "Both", 1),
    ("Sprouted Moong Salad", "Salads", "Breakfast", 80, 6, 12, 1, 4, "1 bowl", "veg", "Both", 1),
    ("Chickpea Salad", "Salads", "Lunch", 160, 8, 24, 4, 6, "1 bowl", "veg", "Both", 1),

    # ── RICE DISHES ──────────────────────────────────────────────────────────
    ("Plain Rice", "Rice Dishes", "Lunch", 200, 4, 44, 0, 1, "1 cup", "veg", "Both", 1),
    ("Brown Rice", "Rice Dishes", "Lunch", 215, 5, 44, 2, 3, "1 cup", "veg", "Both", 1),
    ("Vegetable Biryani", "Rice Dishes", "Lunch", 310, 8, 52, 8, 4, "1 plate", "veg", "Both", 1),
    ("Peas Pulao", "Rice Dishes", "Lunch", 280, 8, 50, 5, 4, "1 plate", "veg", "Both", 1),
    ("Khichdi", "Rice Dishes", "Dinner", 220, 9, 38, 4, 5, "1 bowl", "veg", "Both", 1),
    ("Moong Dal Khichdi", "Rice Dishes", "Dinner", 200, 10, 34, 4, 6, "1 bowl", "veg", "Both", 1),
    ("Jeera Rice", "Rice Dishes", "Lunch", 240, 4, 46, 4, 2, "1 cup", "veg", "Both", 1),
    ("Sindhi Biryani", "Rice Dishes", "Lunch", 420, 26, 48, 15, 2, "1 plate", "non-veg", "Pakistani", 0),
    ("Hyderabadi Biryani", "Rice Dishes", "Lunch", 450, 28, 50, 16, 2, "1 plate", "non-veg", "Indian", 0),
    ("Yakhni Pulao", "Rice Dishes", "Lunch", 380, 22, 46, 12, 2, "1 plate", "non-veg", "Pakistani", 0),
    ("Kabuli Pulao", "Rice Dishes", "Lunch", 420, 20, 52, 14, 3, "1 plate", "non-veg", "Pakistani", 0),

    # ── BREADS & ROTI ─────────────────────────────────────────────────────────
    ("Chapati (1)", "Bread & Roti", "Any", 80, 3, 16, 1, 2, "1 chapati", "veg", "Both", 1),
    ("Whole Wheat Roti (1)", "Bread & Roti", "Any", 70, 3, 14, 1, 2, "1 roti", "veg", "Both", 1),
    ("Multigrain Roti (1)", "Bread & Roti", "Any", 75, 4, 13, 2, 3, "1 roti", "veg", "Both", 1),
    ("Aloo Paratha", "Bread & Roti", "Breakfast", 380, 8, 56, 14, 5, "1 paratha", "veg", "Both", 0),
    ("Plain Paratha", "Bread & Roti", "Breakfast", 300, 6, 42, 12, 3, "1 paratha", "veg", "Both", 0),
    ("Missi Roti", "Bread & Roti", "Breakfast", 180, 8, 28, 5, 5, "1 roti", "veg", "Pakistani", 1),
    ("Naan (1)", "Bread & Roti", "Any", 260, 8, 48, 4, 2, "1 naan", "veg", "Both", 0),
    ("Tandoori Roti", "Bread & Roti", "Any", 100, 4, 18, 2, 2, "1 roti", "veg", "Both", 1),
    ("Puri (1)", "Bread & Roti", "Breakfast", 160, 3, 22, 7, 1, "1 puri", "veg", "Indian", 0),
    ("Halwa Puri", "Street Food", "Breakfast", 550, 8, 80, 22, 4, "1 plate", "veg", "Pakistani", 0),
    ("Lachha Paratha", "Bread & Roti", "Breakfast", 320, 7, 44, 13, 3, "1 paratha", "veg", "Both", 0),
    ("Besan Roti", "Bread & Roti", "Breakfast", 160, 7, 24, 5, 4, "1 roti", "veg", "Pakistani", 1),

    # ── BREAKFAST ITEMS ───────────────────────────────────────────────────────
    ("Oats with Banana", "Breakfast", "Breakfast", 250, 8, 44, 5, 6, "1 bowl", "veg", "Both", 1),
    ("Oatmeal with Milk", "Breakfast", "Breakfast", 280, 10, 46, 6, 5, "1 bowl", "veg", "Both", 1),
    ("Oats with Nuts", "Breakfast", "Breakfast", 320, 10, 42, 12, 6, "1 bowl", "veg", "Both", 1),
    ("Doodh Dalia (Milk Porridge)", "Breakfast", "Breakfast", 220, 9, 36, 5, 4, "1 bowl", "veg", "Pakistani", 1),
    ("Semolina (Suji) Porridge", "Breakfast", "Breakfast", 200, 5, 38, 4, 2, "1 bowl", "veg", "Both", 1),
    ("Besan Chilla", "Breakfast", "Breakfast", 180, 10, 22, 6, 5, "2 pieces", "veg", "Indian", 1),
    ("Poha", "Breakfast", "Breakfast", 200, 4, 36, 5, 3, "1 bowl", "veg", "Indian", 1),
    ("Upma", "Breakfast", "Breakfast", 220, 5, 38, 6, 3, "1 bowl", "veg", "Indian", 1),
    ("Idli (2)", "Breakfast", "Breakfast", 130, 4, 26, 1, 2, "2 pieces", "veg", "Indian", 1),
    ("Dosa (Plain)", "Breakfast", "Breakfast", 160, 4, 30, 3, 2, "1 piece", "veg", "Indian", 1),
    ("Masala Dosa", "Breakfast", "Breakfast", 280, 6, 44, 9, 4, "1 piece", "veg", "Indian", 1),
    ("Uttapam", "Breakfast", "Breakfast", 220, 6, 36, 6, 3, "1 piece", "veg", "Indian", 1),
    ("Prata/Paratha with Dahi", "Breakfast", "Breakfast", 380, 10, 52, 14, 4, "1 serving", "veg", "Both", 0),

    # ── DAIRY & HIGH PROTEIN ──────────────────────────────────────────────────
    ("Greek Yogurt", "Eggs & Dairy", "Breakfast", 100, 10, 6, 4, 0, "150g", "veg", "Both", 1),
    ("Dahi (Plain Yogurt)", "Eggs & Dairy", "Any", 80, 5, 8, 3, 0, "1 cup", "veg", "Both", 1),
    ("Low Fat Milk", "Eggs & Dairy", "Any", 90, 8, 12, 2, 0, "1 glass", "veg", "Both", 1),
    ("Full Fat Milk", "Eggs & Dairy", "Any", 150, 8, 12, 8, 0, "1 glass", "veg", "Both", 1),
    ("Lassi (Sweet)", "Drinks", "Any", 180, 6, 28, 6, 0, "1 glass", "veg", "Pakistani", 0),
    ("Lassi (Salted)", "Drinks", "Any", 100, 6, 10, 4, 0, "1 glass", "veg", "Pakistani", 1),
    ("Mango Lassi", "Drinks", "Any", 220, 5, 38, 5, 1, "1 glass", "veg", "Pakistani", 0),
    ("Chaas (Buttermilk)", "Drinks", "Any", 60, 3, 6, 2, 0, "1 glass", "veg", "Both", 1),
    ("Paneer (Cottage Cheese)", "Paneer", "Any", 260, 18, 4, 20, 0, "100g", "veg", "Both", 1),
    ("Cottage Cheese (Low Fat)", "Eggs & Dairy", "Breakfast", 110, 16, 4, 3, 0, "100g", "veg", "Both", 1),
    ("Kheer", "Desserts", "Dinner", 260, 7, 44, 7, 1, "1 bowl", "veg", "Both", 0),
    ("Raita", "Eggs & Dairy", "Lunch", 80, 4, 10, 2, 1, "1 bowl", "veg", "Both", 1),
    ("Sheer Khurma", "Desserts", "Breakfast", 380, 9, 54, 14, 2, "1 bowl", "veg", "Pakistani", 0),

    # ── NUTS & SEEDS (Stress Relief + Weight Gain) ────────────────────────────
    ("Mixed Nuts (Almonds, Walnuts)", "Nuts", "Snack", 200, 5, 8, 18, 3, "30g", "veg", "Both", 1),
    ("Almonds", "Nuts", "Snack", 170, 6, 6, 15, 3, "30g", "veg", "Both", 1),
    ("Walnuts", "Nuts", "Snack", 190, 4, 4, 19, 2, "30g", "veg", "Both", 1),
    ("Peanuts (Roasted)", "Nuts", "Snack", 180, 8, 6, 14, 2, "30g", "veg", "Both", 1),
    ("Peanut Butter on Toast", "Nuts", "Breakfast", 280, 10, 28, 16, 3, "2 slices", "veg", "Both", 1),
    ("Cashews", "Nuts", "Snack", 160, 5, 9, 13, 1, "30g", "veg", "Both", 1),
    ("Dates (Khajoor)", "Fruits", "Snack", 120, 1, 32, 0, 3, "4 dates", "veg", "Both", 1),
    ("Chikki (Peanut Brittle)", "Snacks", "Snack", 220, 5, 30, 10, 2, "2 pieces", "veg", "Indian", 0),
    ("Trail Mix", "Nuts", "Snack", 240, 6, 24, 14, 4, "40g", "veg", "Both", 1),
    ("Chia Seeds Pudding", "Healthy Options", "Breakfast", 180, 5, 20, 9, 10, "1 bowl", "veg", "Both", 1),
    ("Flaxseed Smoothie", "Healthy Options", "Breakfast", 200, 6, 24, 9, 8, "1 glass", "veg", "Both", 1),

    # ── FRUITS ────────────────────────────────────────────────────────────────
    ("Banana", "Fruits", "Snack", 90, 1, 23, 0, 3, "1 medium", "veg", "Both", 1),
    ("Apple", "Fruits", "Snack", 80, 0, 21, 0, 4, "1 medium", "veg", "Both", 1),
    ("Mango", "Fruits", "Snack", 100, 1, 25, 0, 3, "1 cup", "veg", "Both", 1),
    ("Papaya", "Fruits", "Breakfast", 60, 1, 15, 0, 2, "1 cup", "veg", "Both", 1),
    ("Guava", "Fruits", "Snack", 70, 3, 16, 1, 5, "1 medium", "veg", "Both", 1),
    ("Watermelon", "Fruits", "Snack", 50, 1, 12, 0, 1, "2 slices", "veg", "Both", 1),
    ("Pomegranate", "Fruits", "Snack", 80, 2, 18, 1, 4, "1 cup", "veg", "Both", 1),
    ("Grapes", "Fruits", "Snack", 70, 1, 18, 0, 1, "1 cup", "veg", "Both", 1),
    ("Orange", "Fruits", "Snack", 60, 1, 15, 0, 3, "1 medium", "veg", "Both", 1),
    ("Strawberries", "Fruits", "Breakfast", 50, 1, 12, 0, 3, "1 cup", "veg", "Both", 1),
    ("Chikoo (Sapodilla)", "Fruits", "Snack", 100, 1, 26, 1, 5, "1 medium", "veg", "Both", 1),
    ("Lychee", "Fruits", "Snack", 65, 1, 17, 0, 1, "10 pieces", "veg", "Both", 1),
    ("Mixed Fruit Salad", "Fruits", "Breakfast", 100, 2, 24, 1, 4, "1 bowl", "veg", "Both", 1),

    # ── DRINKS & SMOOTHIES (Stress Relief) ───────────────────────────────────
    ("Green Tea", "Drinks", "Any", 2, 0, 0, 0, 0, "1 cup", "veg", "Both", 1),
    ("Lemon Water", "Drinks", "Any", 10, 0, 3, 0, 0, "1 glass", "veg", "Both", 1),
    ("Banana Milk Shake", "Drinks", "Breakfast", 280, 8, 48, 6, 3, "1 glass", "veg", "Both", 1),
    ("Mango Shake", "Drinks", "Breakfast", 300, 6, 52, 7, 2, "1 glass", "veg", "Both", 0),
    ("Protein Shake (Milk)", "Drinks", "Breakfast", 200, 24, 18, 4, 1, "1 glass", "non-veg", "Both", 1),
    ("Almond Milk", "Drinks", "Any", 60, 2, 6, 3, 1, "1 glass", "veg", "Both", 1),
    ("Coconut Water", "Drinks", "Any", 45, 2, 9, 0, 0, "1 glass", "veg", "Both", 1),
    ("Ginger Tea (Adrak Chai)", "Drinks", "Any", 30, 1, 6, 1, 0, "1 cup", "veg", "Both", 1),
    ("Turmeric Milk (Haldi Doodh)", "Drinks", "Any", 130, 6, 14, 5, 1, "1 glass", "veg", "Both", 1),
    ("Fruit Smoothie", "Drinks", "Breakfast", 160, 4, 32, 2, 3, "1 glass", "veg", "Both", 1),
    ("Rooh Afza Drink", "Drinks", "Any", 100, 0, 26, 0, 0, "1 glass", "veg", "Pakistani", 0),
    ("Sattu Drink", "Drinks", "Breakfast", 150, 8, 24, 2, 4, "1 glass", "veg", "Indian", 1),

    # ── STREET FOOD (Weight Gain) ─────────────────────────────────────────────
    ("Samosa (2)", "Street Food", "Snack", 260, 5, 34, 12, 3, "2 pieces", "veg", "Both", 0),
    ("Pakora (Mixed)", "Street Food", "Snack", 240, 6, 28, 12, 3, "5 pieces", "veg", "Both", 0),
    ("Aloo Tikki", "Street Food", "Snack", 200, 4, 30, 8, 4, "2 pieces", "veg", "Indian", 0),
    ("Dahi Puri", "Street Food", "Snack", 180, 5, 28, 6, 3, "6 pieces", "veg", "Indian", 0),
    ("Pani Puri", "Street Food", "Snack", 150, 3, 28, 4, 3, "6 pieces", "veg", "Indian", 0),
    ("Vada Pav", "Street Food", "Snack", 280, 6, 42, 10, 4, "1 serving", "veg", "Indian", 0),
    ("Shawarma", "Street Food", "Lunch", 400, 20, 40, 20, 3, "1 wrap", "non-veg", "Pakistani", 0),
    ("Gol Gappa", "Street Food", "Snack", 140, 3, 26, 4, 3, "6 pieces", "veg", "Both", 0),
    ("Tikka Roll", "Street Food", "Lunch", 420, 22, 48, 16, 3, "1 roll", "non-veg", "Pakistani", 0),
    ("Nihari with Naan", "Street Food", "Breakfast", 600, 36, 60, 28, 3, "1 serving", "non-veg", "Pakistani", 0),
    ("Chicken Shawarma Wrap", "Street Food", "Lunch", 420, 24, 42, 18, 3, "1 wrap", "non-veg", "Pakistani", 0),
    ("Falafel Wrap", "Street Food", "Lunch", 380, 14, 48, 16, 6, "1 wrap", "veg", "Both", 1),
    ("Paratha Roll", "Street Food", "Lunch", 440, 18, 54, 18, 4, "1 roll", "non-veg", "Pakistani", 0),

    # ── HEALTHY SNACKS ────────────────────────────────────────────────────────
    ("Roasted Chana", "Healthy Options", "Snack", 130, 8, 18, 3, 5, "40g", "veg", "Both", 1),
    ("Makhana (Fox Nuts)", "Healthy Options", "Snack", 110, 4, 20, 2, 1, "30g", "veg", "Both", 1),
    ("Rice Cakes", "Healthy Options", "Snack", 100, 2, 22, 1, 1, "2 pieces", "veg", "Both", 1),
    ("Whole Wheat Biscuits", "Snacks", "Snack", 140, 3, 24, 4, 2, "4 pieces", "veg", "Both", 1),
    ("Sprouts (Mixed)", "Healthy Options", "Breakfast", 90, 6, 14, 1, 4, "1 bowl", "veg", "Both", 1),
    ("Corn on the Cob", "Healthy Options", "Snack", 130, 3, 28, 2, 3, "1 cob", "veg", "Both", 1),
    ("Hummus with Pita", "Healthy Options", "Snack", 220, 8, 28, 9, 5, "1 serving", "veg", "Both", 1),
    ("Cucumber Sticks with Dip", "Healthy Options", "Snack", 60, 2, 10, 2, 2, "1 serving", "veg", "Both", 1),
    ("Fruit Chaat", "Healthy Options", "Snack", 110, 2, 26, 1, 4, "1 bowl", "veg", "Both", 1),

    # ── SOUPS ────────────────────────────────────────────────────────────────
    ("Tomato Soup", "Soups", "Dinner", 90, 2, 14, 3, 2, "1 bowl", "veg", "Both", 1),
    ("Chicken Soup", "Soups", "Dinner", 120, 18, 6, 3, 1, "1 bowl", "non-veg", "Both", 1),
    ("Vegetable Soup", "Soups", "Dinner", 80, 3, 12, 2, 3, "1 bowl", "veg", "Both", 1),
    ("Lentil Soup", "Soups", "Dinner", 130, 9, 18, 2, 6, "1 bowl", "veg", "Both", 1),
    ("Spinach Soup", "Soups", "Dinner", 70, 4, 8, 2, 3, "1 bowl", "veg", "Both", 1),
    ("Pumpkin Soup", "Soups", "Dinner", 80, 2, 14, 2, 2, "1 bowl", "veg", "Both", 1),
    ("Bone Broth", "Soups", "Dinner", 50, 9, 0, 1, 0, "1 bowl", "non-veg", "Both", 1),
    ("Shorba (Meat Broth)", "Soups", "Dinner", 100, 12, 4, 4, 1, "1 bowl", "non-veg", "Pakistani", 1),
    ("Corn Soup", "Soups", "Dinner", 100, 3, 18, 2, 2, "1 bowl", "veg", "Both", 1),
    ("Mulligatawny Soup", "Soups", "Dinner", 150, 8, 16, 6, 3, "1 bowl", "non-veg", "Indian", 1),

    # ── DESSERTS ──────────────────────────────────────────────────────────────
    ("Gulab Jamun (2)", "Desserts", "Dinner", 200, 3, 36, 6, 1, "2 pieces", "veg", "Both", 0),
    ("Jalebi (2)", "Desserts", "Breakfast", 180, 2, 38, 4, 0, "2 pieces", "veg", "Both", 0),
    ("Ladoo (Besan)", "Desserts", "Snack", 160, 4, 24, 6, 2, "2 pieces", "veg", "Both", 0),
    ("Barfi", "Desserts", "Snack", 180, 4, 28, 6, 1, "2 pieces", "veg", "Both", 0),
    ("Gajar Halwa", "Desserts", "Dinner", 220, 4, 36, 8, 3, "1 bowl", "veg", "Both", 0),
    ("Shahi Tukda", "Desserts", "Dinner", 300, 7, 48, 10, 1, "1 serving", "veg", "Pakistani", 0),
    ("Sewaiyan", "Desserts", "Breakfast", 280, 7, 46, 8, 2, "1 bowl", "veg", "Pakistani", 0),
    ("Firni", "Desserts", "Dinner", 200, 5, 34, 5, 1, "1 bowl", "veg", "Pakistani", 0),
    ("Kulfi", "Desserts", "Snack", 180, 5, 26, 6, 0, "1 piece", "veg", "Both", 0),
    ("Rasmalai", "Desserts", "Dinner", 220, 8, 32, 7, 0, "2 pieces", "veg", "Indian", 0),
    ("Zarda", "Desserts", "Dinner", 360, 5, 60, 12, 2, "1 bowl", "veg", "Pakistani", 0),
]

print(f"Base foods: {len(BASE_FOODS)}")

# ─────────────────────────────────────────────────────────────────────────────
# GENERATE VARIATIONS — portioned differently, cooked differently, etc.
# ─────────────────────────────────────────────────────────────────────────────

def make_variation(food, suffix, cal_factor, protein_factor, carb_factor, fat_factor):
    name, cat, meal, cal, prot, carb, fat, fib, serv, diet, region, healthy = food
    return (
        f"{name} ({suffix})",
        cat, meal,
        round(cal * cal_factor),
        round(prot * protein_factor, 1),
        round(carb * carb_factor, 1),
        round(fat * fat_factor, 1),
        fib, serv, diet, region, healthy
    )

variations = []
variation_rules = [
    ("Small Portion", 0.6, 0.6, 0.6, 0.6),
    ("Large Portion", 1.5, 1.5, 1.5, 1.5),
    ("Extra Protein", 1.1, 1.4, 0.9, 1.0),
    ("Low Fat Version", 0.85, 1.0, 1.0, 0.5),
    ("With Brown Rice", 1.1, 1.0, 1.2, 1.0),
    ("With Salad", 1.05, 1.05, 1.05, 1.0),
]

# Apply variations to ~60% of foods to generate bulk
for food in BASE_FOODS:
    for suffix, cf, pf, carbf, fatf in variation_rules:
        if food[3] > 50:  # Only vary foods with >50 cals
            variations.append(make_variation(food, suffix, cf, pf, carbf, fatf))

print(f"Generated {len(variations)} variations")

# ─────────────────────────────────────────────────────────────────────────────
# ADDITIONAL SPECIFIC FOODS TO HIT 1000+ ROWS
# ─────────────────────────────────────────────────────────────────────────────

EXTRA_FOODS = [
    # More Weight Loss specific
    ("Steamed Broccoli", "Vegetables", "Dinner", 55, 4, 10, 1, 4, "1 bowl", "veg", "Both", 1),
    ("Boiled Sweet Potato", "Vegetables", "Lunch", 130, 2, 30, 0, 4, "1 medium", "veg", "Both", 1),
    ("Grilled Zucchini", "Vegetables", "Dinner", 40, 2, 6, 1, 2, "1 bowl", "veg", "Both", 1),
    ("Steamed Cauliflower", "Vegetables", "Dinner", 50, 4, 8, 1, 3, "1 bowl", "veg", "Both", 1),
    ("Boiled Chickpeas", "Dals", "Lunch", 160, 9, 26, 3, 8, "1 cup", "veg", "Both", 1),
    ("Egg White Scramble", "Eggs & Dairy", "Breakfast", 80, 17, 1, 1, 0, "3 whites", "non-veg", "Both", 1),
    ("Tuna Salad", "Fish", "Lunch", 180, 28, 4, 6, 2, "1 bowl", "non-veg", "Both", 1),
    ("Sardines in Water", "Fish", "Lunch", 170, 24, 0, 8, 0, "1 can", "non-veg", "Both", 1),
    ("Grilled Salmon", "Fish", "Dinner", 230, 30, 0, 12, 0, "150g", "non-veg", "Both", 1),
    ("Quinoa Bowl", "Healthy Options", "Lunch", 220, 8, 38, 4, 5, "1 bowl", "veg", "Both", 1),
    ("Brown Rice with Dal", "Rice Dishes", "Lunch", 340, 14, 60, 5, 8, "1 plate", "veg", "Both", 1),
    ("Vegetable Stir Fry", "Vegetables", "Dinner", 130, 4, 18, 5, 5, "1 bowl", "veg", "Both", 1),
    ("Cucumber Raita", "Salads", "Lunch", 65, 4, 7, 2, 1, "1 bowl", "veg", "Both", 1),
    ("Mint Chutney", "Condiments", "Any", 20, 1, 3, 0, 1, "2 tbsp", "veg", "Both", 1),
    ("Tomato Chutney", "Condiments", "Any", 30, 1, 6, 0, 1, "2 tbsp", "veg", "Both", 1),
    # More Muscle Gain
    ("Protein Oats", "Breakfast", "Breakfast", 350, 28, 42, 8, 6, "1 bowl", "non-veg", "Both", 1),
    ("Chicken Rice Bowl", "Rice Dishes", "Lunch", 420, 34, 44, 10, 3, "1 bowl", "non-veg", "Both", 1),
    ("Beef Steak", "Meat", "Dinner", 380, 38, 0, 24, 0, "200g", "non-veg", "Both", 1),
    ("Tuna Rice Bowl", "Rice Dishes", "Lunch", 360, 30, 42, 6, 2, "1 bowl", "non-veg", "Both", 1),
    ("Egg Omelette with Veggies", "Eggs & Dairy", "Breakfast", 250, 18, 8, 16, 3, "3 eggs", "non-veg", "Both", 1),
    ("Lentil Chicken Soup", "Soups", "Dinner", 200, 20, 16, 6, 5, "1 bowl", "non-veg", "Both", 1),
    ("Paneer Scramble", "Paneer", "Breakfast", 280, 20, 8, 20, 2, "1 serving", "veg", "Indian", 1),
    ("Soya Chunks Curry", "Healthy Options", "Lunch", 240, 26, 20, 6, 4, "1 bowl", "veg", "Indian", 1),
    ("Soya Keema", "Healthy Options", "Lunch", 220, 24, 16, 6, 5, "1 serving", "veg", "Indian", 1),
    ("Chickpea Curry", "Dals", "Dinner", 250, 12, 38, 6, 10, "1 bowl", "veg", "Both", 1),
    # More Stress Relief
    ("Dark Chocolate (1 square)", "Snacks", "Snack", 60, 1, 8, 4, 1, "1 square", "veg", "Both", 1),
    ("Warm Milk with Honey", "Drinks", "Any", 140, 7, 20, 4, 0, "1 glass", "veg", "Both", 1),
    ("Chamomile Tea", "Drinks", "Any", 2, 0, 0, 0, 0, "1 cup", "veg", "Both", 1),
    ("Ashwagandha Milk", "Drinks", "Any", 150, 7, 16, 6, 0, "1 glass", "veg", "Both", 1),
    ("Banana Oat Smoothie", "Drinks", "Breakfast", 280, 8, 48, 5, 5, "1 glass", "veg", "Both", 1),
    ("Avocado Toast", "Breakfast", "Breakfast", 260, 6, 28, 14, 7, "1 slice", "veg", "Both", 1),
    ("Sabzi Khichdi", "Rice Dishes", "Dinner", 240, 8, 40, 5, 6, "1 bowl", "veg", "Both", 1),
    ("Methi Thepla", "Bread & Roti", "Breakfast", 160, 5, 24, 5, 4, "2 pieces", "veg", "Indian", 1),
    # More Weight Gain
    ("Paratha with Butter & Dahi", "Bread & Roti", "Breakfast", 480, 12, 52, 26, 4, "2 parathas", "veg", "Pakistani", 0),
    ("Biryani (Double Portion)", "Rice Dishes", "Lunch", 800, 50, 96, 28, 4, "2 plates", "non-veg", "Pakistani", 0),
    ("Lasagna with Meat", "Western", "Dinner", 500, 28, 52, 22, 3, "1 serving", "non-veg", "Both", 0),
    ("Full English Breakfast", "Breakfast", "Breakfast", 600, 30, 40, 36, 4, "1 plate", "non-veg", "Both", 0),
    ("Peanut Butter Banana Shake", "Drinks", "Breakfast", 420, 14, 56, 16, 5, "1 glass", "veg", "Both", 0),
    ("Aloo Paratha with Butter", "Bread & Roti", "Breakfast", 460, 9, 62, 20, 5, "2 parathas", "veg", "Pakistani", 0),
    ("Rice Kheer (Full Bowl)", "Desserts", "Dinner", 380, 10, 60, 10, 1, "1 bowl", "veg", "Both", 0),
    ("Chicken Handi (Large)", "Curries", "Dinner", 500, 38, 14, 34, 3, "1 large serving", "non-veg", "Pakistani", 0),
    # More General Health
    ("Oats with Fruits", "Breakfast", "Breakfast", 280, 9, 50, 5, 7, "1 bowl", "veg", "Both", 1),
    ("Mixed Dal", "Dals", "Dinner", 200, 13, 28, 4, 9, "1 bowl", "veg", "Both", 1),
    ("Grilled Veggie Wrap", "Street Food", "Lunch", 300, 10, 40, 10, 6, "1 wrap", "veg", "Both", 1),
    ("Cucumber Mint Salad", "Salads", "Lunch", 45, 2, 8, 1, 2, "1 bowl", "veg", "Both", 1),
    ("Baked Sweet Potato", "Vegetables", "Dinner", 140, 2, 32, 0, 4, "1 medium", "veg", "Both", 1),
    ("Steamed Rice with Sabzi", "Rice Dishes", "Lunch", 320, 8, 58, 5, 5, "1 plate", "veg", "Both", 1),
    ("Palak Soup", "Soups", "Dinner", 75, 5, 8, 3, 3, "1 bowl", "veg", "Both", 1),
    ("Watermelon Salad", "Salads", "Lunch", 70, 1, 16, 1, 1, "1 bowl", "veg", "Both", 1),
    ("Moong Dal Chilla", "Breakfast", "Breakfast", 160, 10, 22, 4, 5, "2 pieces", "veg", "Indian", 1),
    ("Vegetable Khichdi", "Rice Dishes", "Dinner", 230, 8, 38, 5, 6, "1 bowl", "veg", "Both", 1),
    ("Dahi Chaat", "Street Food", "Snack", 150, 6, 22, 4, 3, "1 bowl", "veg", "Both", 1),
]

print(f"Extra foods: {len(EXTRA_FOODS)}")

# ─────────────────────────────────────────────────────────────────────────────
# COMBINE ALL FOODS
# ─────────────────────────────────────────────────────────────────────────────

all_foods = BASE_FOODS + EXTRA_FOODS + variations
print(f"Total rows before dedup: {len(all_foods)}")

cols = ['food_name', 'category', 'meal_time', 'calories_per_serving',
        'protein_g', 'carbs_g', 'fat_g', 'fiber_g', 'serving_size',
        'diet_type', 'region', 'is_healthy']

df = pd.DataFrame(all_foods, columns=cols)
df = df.drop_duplicates(subset=['food_name'])
print(f"After dedup: {len(df)} rows")

# ─────────────────────────────────────────────────────────────────────────────
# ASSIGN GOAL COLUMNS WITH SMART RULES
# ─────────────────────────────────────────────────────────────────────────────

# Weight Loss: low cal, high fiber, low fat
df['suitable_for_weight_loss'] = (
    (df['calories_per_serving'] <= 280) &
    (df['fat_g'] <= 12) &
    (df['fiber_g'] >= 2)
).astype(int)

# Weight Gain: high calorie, high carbs/protein
df['suitable_for_weight_gain'] = (
    (df['calories_per_serving'] >= 350) &
    ((df['carbs_g'] >= 38) | (df['protein_g'] >= 22))
).astype(int)

# Muscle Gain: high protein, moderate calories
df['suitable_for_muscle_gain'] = (
    (df['protein_g'] >= 14) &
    (df['calories_per_serving'] >= 150) &
    (df['calories_per_serving'] <= 650)
).astype(int)

# General Health: balanced, healthy flag
df['suitable_for_general_health'] = (
    (df['is_healthy'] == 1) &
    (df['calories_per_serving'] >= 80) &
    (df['calories_per_serving'] <= 420) &
    (df['fiber_g'] >= 2)
).astype(int)

# Stress Relief: complex carbs, low-moderate fat, stress-food keywords
stress_kw = ['oat', 'banana', 'milk', 'almond', 'walnut', 'yogurt', 'dahi',
             'lassi', 'spinach', 'palak', 'egg', 'chicken', 'fish', 'salmon',
             'green', 'fruit', 'date', 'khajoor', 'haleem', 'dal', 'lentil',
             'chana', 'dark chocolate', 'chamomile', 'ashwagandha', 'warm milk',
             'smoothie', 'avocado', 'honey', 'turmeric', 'coconut', 'chia',
             'flax', 'pomegranate', 'guava', 'papaya']

def is_stress_food(row):
    name_lower = str(row['food_name']).lower()
    by_keyword = any(kw in name_lower for kw in stress_kw)
    by_macros = (20 <= row['carbs_g'] <= 65) and (row['fat_g'] <= 18) and (row['fiber_g'] >= 2)
    return 1 if (by_keyword or by_macros) else 0

df['suitable_for_stress_relief'] = df.apply(is_stress_food, axis=1)

# Medical conditions
df['suitable_for_diabetes'] = (
    (df['carbs_g'] <= 30) & (df['fiber_g'] >= 3) & (df['calories_per_serving'] <= 300)
).astype(int)
df['suitable_for_hypertension'] = (
    (df['fat_g'] <= 10) & (df['calories_per_serving'] <= 350) & (df['fiber_g'] >= 2)
).astype(int)

# ─────────────────────────────────────────────────────────────────────────────
# VALIDATE GOAL COVERAGE
# ─────────────────────────────────────────────────────────────────────────────

goal_cols = {
    'Weight Loss':    'suitable_for_weight_loss',
    'Weight Gain':    'suitable_for_weight_gain',
    'Muscle Gain':    'suitable_for_muscle_gain',
    'General Health': 'suitable_for_general_health',
    'Stress Relief':  'suitable_for_stress_relief',
}

print("\n📊 Food counts per goal:")
for goal, col in goal_cols.items():
    count = df[col].sum()
    print(f"  {goal}: {count} foods")

# ─────────────────────────────────────────────────────────────────────────────
# SAVE CSV
# ─────────────────────────────────────────────────────────────────────────────

final_cols = [
    'food_name', 'category', 'meal_time', 'calories_per_serving',
    'protein_g', 'carbs_g', 'fat_g', 'fiber_g', 'serving_size',
    'diet_type', 'region', 'is_healthy',
    'suitable_for_weight_loss', 'suitable_for_weight_gain',
    'suitable_for_muscle_gain', 'suitable_for_general_health',
    'suitable_for_stress_relief', 'suitable_for_diabetes', 'suitable_for_hypertension'
]
df = df[final_cols].reset_index(drop=True)
out_path = os.path.join(SCRIPT_DIR, 'pakistani_indian_nutrition.csv')
df.to_csv(out_path, index=False)
print(f"\n✅ Saved {len(df)} rows → {out_path}")

# ─────────────────────────────────────────────────────────────────────────────
# RETRAIN MODEL
# ─────────────────────────────────────────────────────────────────────────────

from sklearn.preprocessing import StandardScaler
from sklearn.neighbors import NearestNeighbors
import joblib

print("\n🏋️  Retraining KNN model on new dataset...")
feature_cols = ['calories_per_serving', 'protein_g', 'carbs_g', 'fat_g', 'fiber_g']
scaler = StandardScaler()
X_scaled = scaler.fit_transform(df[feature_cols])

knn_model = NearestNeighbors(n_neighbors=10, metric='euclidean')
knn_model.fit(X_scaled)

joblib.dump(knn_model, os.path.join(SCRIPT_DIR, 'nutrition_knn_model.pkl'))
joblib.dump(scaler,    os.path.join(SCRIPT_DIR, 'nutrition_scaler.pkl'))
joblib.dump(df.to_dict('records'), os.path.join(SCRIPT_DIR, 'nutrition_data.pkl'))
joblib.dump({
    'categories': df['category'].unique().tolist(),
    'meal_times': df['meal_time'].unique().tolist(),
    'diet_types': df['diet_type'].unique().tolist(),
    'regions':    df['region'].unique().tolist(),
    'total_foods': len(df),
    'goals': list(goal_cols.keys()),
}, os.path.join(SCRIPT_DIR, 'nutrition_metadata.pkl'))

print("✅ Model saved!")

# ─────────────────────────────────────────────────────────────────────────────
# QUICK SANITY CHECK — sample meals per goal
# ─────────────────────────────────────────────────────────────────────────────

print("\n🧪 Sample foods per goal:")
for goal, col in goal_cols.items():
    pool = df[df[col] == 1]
    sample = pool.sample(min(3, len(pool)))[['food_name', 'calories_per_serving', 'protein_g']].values
    print(f"\n  [{goal}]")
    for row in sample:
        print(f"    {row[0]} — {int(row[1])} kcal, {row[2]}g protein")

print("\n✅ Done! Dataset and model ready.")
