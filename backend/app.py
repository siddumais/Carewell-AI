from flask import Flask, request, jsonify
from flask_cors import CORS
from pymongo import MongoClient
import certifi
import joblib
import pandas as pd
import numpy as np
import os
import json
from datetime import datetime, timedelta
from bson.objectid import ObjectId
from openai import OpenAI
from dotenv import load_dotenv
import random
import smtplib
from email.mime.text import MIMEText

class NpEncoder(json.JSONEncoder):
    """Custom JSON encoder that handles numpy types."""
    def default(self, obj):
        if isinstance(obj, (np.integer,)):
            return int(obj)
        if isinstance(obj, (np.floating,)):
            return float(obj)
        if isinstance(obj, np.ndarray):
            return obj.tolist()
        return super().default(obj)
from email.mime.multipart import MIMEMultipart
try:
    from google import genai as google_genai
    _gemini_client = google_genai.Client(api_key=os.getenv("GEMINI_API_KEY", ""))
    GEMINI_AVAILABLE = True
except Exception:
    GEMINI_AVAILABLE = False
    _gemini_client = None

# Load environment variables
load_dotenv()

app = Flask(__name__)
app.json_encoder = NpEncoder
CORS(app)

# Database Connection
MONGO_URI = "mongodb+srv://radys:1212cluster@cluster0.dbgw1qp.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0"
try:
    client = MongoClient(MONGO_URI, connect=False, serverSelectionTimeoutMS=5000, tlsCAFile=certifi.where())
    db = client['carewell_ai']
    print("✅ MongoDB client created (lazy connection)")
except Exception as e:
    print(f"⚠️ MongoDB init warning: {e}")
    client = None
    db = None
users_collection = db['users']
plans_collection = db['workout_plans']
otp_collection = db['otp_verifications']

# Load Model
MODEL_PATH = os.path.join(os.path.dirname(__file__), '../model_training/carewell_model.pkl')
try:
    model = joblib.load(MODEL_PATH)
    print("Model loaded successfully!")
except Exception as e:
    print(f"Error loading model: {e}")
    model = None

# Initialize OpenAI Client
openai_client = OpenAI(api_key=os.getenv("OPENAI_API_KEY"))

# Load Nutrition Model
NUTRITION_DATA_PATH = os.path.join(os.path.dirname(__file__), '../model_training/nutrition_data.pkl')
NUTRITION_SCALER_PATH = os.path.join(os.path.dirname(__file__), '../model_training/nutrition_scaler.pkl')
NUTRITION_KNN_PATH = os.path.join(os.path.dirname(__file__), '../model_training/nutrition_knn_model.pkl')
NUTRITION_CSV_PATH = os.path.join(os.path.dirname(__file__), '../model_training/pakistani_indian_nutrition.csv')

try:
    nutrition_df = pd.read_csv(NUTRITION_CSV_PATH)
    nutrition_scaler = joblib.load(NUTRITION_SCALER_PATH)
    nutrition_knn = joblib.load(NUTRITION_KNN_PATH)
    print(f"✅ Nutrition model loaded: {len(nutrition_df)} food items")
except Exception as e:
    print(f"⚠️ Nutrition model not loaded (run train_nutrition_model.py first): {e}")
    nutrition_df = None
    nutrition_scaler = None
    nutrition_knn = None

nutrition_collection = db['nutrition_plans']

@app.route('/api/health', methods=['GET'])
def health_check():
    return jsonify({"status": "healthy", "model_loaded": model is not None, "db": "connected"})

# Exercise Metadata Database
# Load Dataset for Lookup
DATASET_PATH = os.path.join(os.path.dirname(__file__), '../model_training/gym recommendation.xlsx')
try:
    df = pd.read_excel(DATASET_PATH)
    # Create a lookup dictionary: Recommendation -> {Exercises, Equipment}
    # We drop duplicates to get unique mappings
    lookup_df = df[['Recommendation', 'Exercises', 'Equipment']].drop_duplicates(subset=['Recommendation'])
    RECOMMENDATION_MAP = {}
    for _, row in lookup_df.iterrows():
        # Strip whitespace from key to ensure match
        key = str(row['Recommendation']).strip()
        RECOMMENDATION_MAP[key] = {
            'exercises': row['Exercises'],
            'equipment': row['Equipment']
        }
    print("Dataset loaded and lookup map created successfully!")
except Exception as e:
    print(f"Error loading dataset: {e}")
    RECOMMENDATION_MAP = {}

# Exercise Image Mapping (Local Assets)
EXERCISE_IMAGES = {
    "Squats": "/exercises/squats.gif",
    "Bodyweight Squats": "/exercises/squats.gif",
    "Goblet Squats": "/exercises/squats.gif",
    "Jump Squats": "/exercises/squats.gif",
    "Deadlifts": "/exercises/deadlifts.gif",
    "Bench presses": "/exercises/bench_press.gif",
    "Push-ups": "/exercises/pushups.gif",
    "Lunges": "/exercises/lunges.gif",
    "Overhead presses": "/exercises/overhead_press.gif",
    "Yoga": "/exercises/yoga.gif",
    "Cardio": "/exercises/cardio.gif",
    "Jumping Jacks": "/exercises/jumping_jacks.gif"
}

# --- Progressive Exercise Library ---
# Exercises are grouped by difficulty tier (Beginner / Intermediate / Advanced)
# and workout type (Cardio / Strength). Each exercise carries sets, reps,
# rest_seconds and calories_per_rep for accurate session tracking.
PROGRESSIVE_EXERCISES = {
    'beginner': {
        'Cardio': [
            {"name": "Jumping Jacks",     "equipment": "None",  "sets": 3, "reps": "20", "rest_seconds": 30, "calories_per_rep": 0.4, "difficulty": "Beginner"},
            {"name": "High Knees",        "equipment": "None",  "sets": 3, "reps": "20", "rest_seconds": 30, "calories_per_rep": 0.5, "difficulty": "Beginner"},
            {"name": "March in Place",    "equipment": "None",  "sets": 2, "reps": "30", "rest_seconds": 20, "calories_per_rep": 0.3, "difficulty": "Beginner"},
            {"name": "Step Touches",      "equipment": "None",  "sets": 3, "reps": "20", "rest_seconds": 20, "calories_per_rep": 0.3, "difficulty": "Beginner"},
            {"name": "Arm Circles",       "equipment": "None",  "sets": 2, "reps": "20", "rest_seconds": 15, "calories_per_rep": 0.2, "difficulty": "Beginner"},
        ],
        'Strength': [
            {"name": "Squats",            "equipment": "None",  "sets": 3, "reps": "10", "rest_seconds": 60, "calories_per_rep": 0.6, "difficulty": "Beginner"},
            {"name": "Wall Push-ups",     "equipment": "None",  "sets": 3, "reps": "10", "rest_seconds": 45, "calories_per_rep": 0.4, "difficulty": "Beginner"},
            {"name": "Glute Bridges",     "equipment": "None",  "sets": 3, "reps": "12", "rest_seconds": 45, "calories_per_rep": 0.4, "difficulty": "Beginner"},
            {"name": "Lunges",            "equipment": "None",  "sets": 2, "reps": "10", "rest_seconds": 60, "calories_per_rep": 0.5, "difficulty": "Beginner"},
            {"name": "Calf Raises",       "equipment": "None",  "sets": 3, "reps": "15", "rest_seconds": 30, "calories_per_rep": 0.2, "difficulty": "Beginner"},
        ],
    },
    'intermediate': {
        'Cardio': [
            {"name": "High Knees",        "equipment": "None",  "sets": 4, "reps": "30", "rest_seconds": 20, "calories_per_rep": 0.5, "difficulty": "Intermediate"},
            {"name": "Jumping Jacks",     "equipment": "None",  "sets": 4, "reps": "30", "rest_seconds": 20, "calories_per_rep": 0.4, "difficulty": "Intermediate"},
            {"name": "Mountain Climbers", "equipment": "None",  "sets": 3, "reps": "20", "rest_seconds": 30, "calories_per_rep": 0.7, "difficulty": "Intermediate"},
            {"name": "Burpees",           "equipment": "None",  "sets": 3, "reps": "8",  "rest_seconds": 60, "calories_per_rep": 1.5, "difficulty": "Intermediate"},
            {"name": "Jump Rope",         "equipment": "Jump Rope", "sets": 4, "reps": "40", "rest_seconds": 30, "calories_per_rep": 0.6, "difficulty": "Intermediate"},
        ],
        'Strength': [
            {"name": "Push-ups",          "equipment": "None",  "sets": 4, "reps": "12", "rest_seconds": 60, "calories_per_rep": 0.7, "difficulty": "Intermediate"},
            {"name": "Squats",            "equipment": "None",  "sets": 4, "reps": "15", "rest_seconds": 60, "calories_per_rep": 0.6, "difficulty": "Intermediate"},
            {"name": "Lunges",            "equipment": "None",  "sets": 3, "reps": "12", "rest_seconds": 60, "calories_per_rep": 0.5, "difficulty": "Intermediate"},
            {"name": "Plank",             "equipment": "None",  "sets": 3, "reps": "30", "rest_seconds": 45, "calories_per_rep": 0.5, "difficulty": "Intermediate"},
            {"name": "Tricep Dips",       "equipment": "Chair", "sets": 3, "reps": "12", "rest_seconds": 45, "calories_per_rep": 0.6, "difficulty": "Intermediate"},
        ],
    },
    'advanced': {
        'Cardio': [
            {"name": "Burpees",           "equipment": "None",  "sets": 5, "reps": "12", "rest_seconds": 45, "calories_per_rep": 1.5, "difficulty": "Advanced"},
            {"name": "Jump Squats",       "equipment": "None",  "sets": 4, "reps": "15", "rest_seconds": 45, "calories_per_rep": 1.0, "difficulty": "Advanced"},
            {"name": "Mountain Climbers", "equipment": "None",  "sets": 4, "reps": "30", "rest_seconds": 30, "calories_per_rep": 0.7, "difficulty": "Advanced"},
            {"name": "High Knees",        "equipment": "None",  "sets": 5, "reps": "40", "rest_seconds": 20, "calories_per_rep": 0.5, "difficulty": "Advanced"},
            {"name": "Jumping Jacks",     "equipment": "None",  "sets": 5, "reps": "40", "rest_seconds": 15, "calories_per_rep": 0.4, "difficulty": "Advanced"},
        ],
        'Strength': [
            {"name": "Push-ups",          "equipment": "None",  "sets": 5, "reps": "20", "rest_seconds": 45, "calories_per_rep": 0.7, "difficulty": "Advanced"},
            {"name": "Jump Squats",       "equipment": "None",  "sets": 4, "reps": "15", "rest_seconds": 60, "calories_per_rep": 1.0, "difficulty": "Advanced"},
            {"name": "Deadlifts",         "equipment": "Barbell or Dumbbells", "sets": 4, "reps": "10", "rest_seconds": 90, "calories_per_rep": 1.0, "difficulty": "Advanced"},
            {"name": "Overhead Press",    "equipment": "Dumbbells", "sets": 4, "reps": "12", "rest_seconds": 75, "calories_per_rep": 0.8, "difficulty": "Advanced"},
            {"name": "Plank",             "equipment": "None",  "sets": 4, "reps": "45", "rest_seconds": 45, "calories_per_rep": 0.5, "difficulty": "Advanced"},
        ],
    },
}

DIFF_LABELS = {
    'beginner':     '🟢 Beginner',
    'intermediate': '🟡 Intermediate',
    'advanced':     '🔴 Advanced',
}

def _get_day_difficulty(day_num):
    if day_num <= 7:   return 'beginner'
    if day_num <= 14:  return 'intermediate'
    return 'advanced'

def _build_progressive_plan(days, fitness_goal='General Health'):
    """Build a fully offline progressive workout plan that escalates in difficulty week by week."""
    FOCUS = {
        'beginner':     {'Cardio': 'Light Cardio & Movement',     'Strength': 'Foundation Strength'},
        'intermediate': {'Cardio': 'Moderate Cardio & Endurance', 'Strength': 'Strength & Conditioning'},
        'advanced':     {'Cardio': 'High-Intensity Intervals',    'Strength': 'Advanced Strength Training'},
    }
    DESC = {
        'beginner':     'Focus on learning the movements and building a daily habit. Take it easy!',
        'intermediate': 'Increase intensity while maintaining proper technique.',
        'advanced':     'Push your limits with high-intensity exercises for maximum results.',
    }
    schedule = []
    for day_num in range(1, days + 1):
        if day_num % 7 == 0:
            schedule.append({
                "day": day_num, "focus": "Rest & Recovery",
                "description": "Allow your muscles to recover. Light walking or stretching is encouraged.",
                "exercises": [], "completed": False, "isRestDay": True,
                "difficulty": "rest", "difficultyLabel": "🛌 Rest Day"
            })
            continue
        diff_key   = _get_day_difficulty(day_num)
        diff_label = DIFF_LABELS[diff_key]
        workout_type = 'Strength' if day_num % 2 == 0 else 'Cardio'
        pool    = PROGRESSIVE_EXERCISES[diff_key][workout_type]
        picked  = random.sample(pool, min(4, len(pool)))
        exercises = []
        for ex in picked:
            ex_copy = dict(ex)
            img_key = ex_copy['name'].split()[0]
            ex_copy['image']        = EXERCISE_IMAGES.get(ex_copy['name'], EXERCISE_IMAGES.get(img_key, "/exercises/cardio.gif"))
            ex_copy['instructions'] = f"{ex_copy['sets']} sets × {ex_copy['reps']} reps | Rest: {ex_copy['rest_seconds']}s"
            exercises.append(ex_copy)
        schedule.append({
            "day": day_num,
            "focus": FOCUS[diff_key][workout_type],
            "description": DESC[diff_key],
            "exercises": exercises,
            "completed": False,
            "difficulty": diff_key,
            "difficultyLabel": diff_label,
            "workoutType": workout_type,
        })
    return schedule



# Helper function to send OTP email with professional template
def send_otp_email(email, otp, user_name):
    try:
        SMTP_SERVER = os.getenv('SMTP_SERVER', 'smtp.gmail.com')
        SMTP_PORT = int(os.getenv('SMTP_PORT', '587'))
        SENDER_EMAIL = os.getenv('SENDER_EMAIL')
        SENDER_PASSWORD = os.getenv('SENDER_PASSWORD')
        
        if not SENDER_EMAIL or not SENDER_PASSWORD:
            print("⚠️ Email credentials not configured in .env file")
            print(f"📧 OTP for {email}: {otp}")
            return False
        
        message = MIMEMultipart('alternative')
        message['From'] = f"CareWell AI <{SENDER_EMAIL}>"
        message['To'] = email
        message['Subject'] = '🔐 Verify Your CareWell AI Account'
        
        html_body = f"""
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
        </head>
        <body style="margin: 0; padding: 0; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f4f4f4;">
            <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f4f4f4; padding: 20px;">
                <tr>
                    <td align="center">
                        <table width="600" cellpadding="0" cellspacing="0" style="background-color: #ffffff; border-radius: 10px; overflow: hidden; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
                            <!-- Header -->
                            <tr>
                                <td style="background: linear-gradient(135deg, #2A9D8F 0%, #264653 100%); padding: 40px 30px; text-align: center;">
                                    <h1 style="color: #ffffff; margin: 0; font-size: 28px; font-weight: bold;">CareWell AI</h1>
                                    <p style="color: #E9F5F4; margin: 10px 0 0 0; font-size: 14px;">Your Personal Fitness Companion</p>
                                </td>
                            </tr>
                            
                            <!-- Content -->
                            <tr>
                                <td style="padding: 40px 30px;">
                                    <h2 style="color: #264653; margin: 0 0 20px 0; font-size: 24px;">Welcome, {user_name}! 👋</h2>
                                    <p style="color: #666666; font-size: 16px; line-height: 1.6; margin: 0 0 25px 0;">
                                        Thank you for signing up with CareWell AI. To complete your registration and start your fitness journey, please verify your email address.
                                    </p>
                                    
                                    <p style="color: #666666; font-size: 16px; margin: 0 0 10px 0;">Your verification code is:</p>
                                    
                                    <!-- OTP Box -->
                                    <div style="background-color: #F0F9F8; border: 2px dashed #2A9D8F; border-radius: 8px; padding: 25px; text-align: center; margin: 20px 0;">
                                        <div style="font-size: 36px; font-weight: bold; color: #2A9D8F; letter-spacing: 8px; font-family: 'Courier New', monospace;">{otp}</div>
                                    </div>
                                    
                                    <div style="background-color: #FFF4E6; border-left: 4px solid #F4A261; padding: 15px; margin: 25px 0; border-radius: 4px;">
                                        <p style="margin: 0; color: #666666; font-size: 14px;">
                                            ⏱️ <strong>This code will expire in 10 minutes</strong><br>
                                            🔒 For your security, never share this code with anyone
                                        </p>
                                    </div>
                                    
                                    <p style="color: #666666; font-size: 14px; line-height: 1.6; margin: 25px 0 0 0;">
                                        If you didn't create an account with CareWell AI, please ignore this email.
                                    </p>
                                </td>
                            </tr>
                            
                            <!-- Footer -->
                            <tr>
                                <td style="background-color: #F8F9FA; padding: 30px; text-align: center; border-top: 1px solid #E9ECEF;">
                                    <p style="color: #999999; font-size: 12px; margin: 0 0 10px 0;">© 2026 CareWell AI. All rights reserved.</p>
                                    <p style="color: #999999; font-size: 12px; margin: 0;">
                                        Need help? Contact us at support@carewell-ai.com
                                    </p>
                                </td>
                            </tr>
                        </table>
                    </td>
                </tr>
            </table>
        </body>
        </html>
        """
        
        message.attach(MIMEText(html_body, 'html'))
        
        with smtplib.SMTP(SMTP_SERVER, SMTP_PORT) as server:
            server.starttls()
            server.login(SENDER_EMAIL, SENDER_PASSWORD)
            server.send_message(message)
        
        print(f"✅ OTP email sent successfully to {email}")
        return True
    except Exception as e:
        print(f"❌ Error sending email: {e}")
        print(f"📧 OTP for {email}: {otp}")
        return False

@app.route('/api/auth/signup', methods=['POST'])
def signup():
    try:
        data = request.json
        email = data.get('email')
        name = data.get('name')
        print(f"📝 Signup attempt for: {email}")
        
        if users_collection.find_one({"email": email}):
            print("⚠️ User already exists")
            return jsonify({"error": "User already exists"}), 400
        
        # Generate 6-digit OTP
        otp = str(random.randint(100000, 999999))
        
        # Store user data and OTP temporarily
        otp_data = {
            "email": email,
            "name": name,
            "password": data['password'],
            "fitnessGoal": data.get('fitnessGoal', 'General Health'),
            "otp": otp,
            "created_at": datetime.utcnow(),
            "expires_at": datetime.utcnow() + timedelta(minutes=10)
        }
        
        # Remove any existing OTP for this email
        otp_collection.delete_many({"email": email})
        
        # Insert new OTP
        otp_collection.insert_one(otp_data)
        
        # Send OTP email
        email_sent = send_otp_email(email, otp, name)
        
        print(f"🔐 OTP generated for: {email}")
        return jsonify({
            "message": "OTP sent to your email" if email_sent else "OTP generated (check console)",
            "email": email,
            "requiresOTP": True
        }), 200
            
    except Exception as e:
        print(f"❌ Signup error: {e}")
        return jsonify({"error": str(e)}), 500

@app.route('/api/auth/verify-otp', methods=['POST'])
def verify_otp():
    try:
        data = request.json
        email = data.get('email')
        otp = data.get('otp')
        
        print(f"🔍 OTP verification attempt for: {email}")
        
        otp_record = otp_collection.find_one({"email": email})
        
        if not otp_record:
            print("❌ OTP not found")
            return jsonify({"error": "OTP not found or expired"}), 400
        
        if datetime.utcnow() > otp_record['expires_at']:
            otp_collection.delete_one({"email": email})
            print("⏰ OTP expired")
            return jsonify({"error": "OTP expired. Please request a new one."}), 400
        
        if otp_record['otp'] != otp:
            print("❌ Invalid OTP")
            return jsonify({"error": "Invalid OTP"}), 400
        
        # OTP is valid, create user
        user = {
            "name": otp_record['name'],
            "email": otp_record['email'],
            "password": otp_record['password'],
            "fitnessGoal": otp_record.get('fitnessGoal'),
            "emailVerified": True,
            "profile": {},
            "created_at": datetime.utcnow()
        }
        
        result = users_collection.insert_one(user)
        otp_collection.delete_one({"email": email})
        
        print(f"✅ User created successfully with ID: {result.inserted_id}")
        
        return jsonify({
            "message": "Email verified and account created",
            "userId": str(result.inserted_id),
            "user": {
                "id": str(result.inserted_id),
                "name": user['name'],
                "email": user['email'],
                "fitnessGoal": user.get('fitnessGoal'),
                "profile": user.get('profile', {})
            }
        }), 201
        
    except Exception as e:
        print(f"❌ OTP verification error: {e}")
        return jsonify({"error": str(e)}), 500

@app.route('/api/auth/resend-otp', methods=['POST'])
def resend_otp():
    try:
        data = request.json
        email = data.get('email')
        
        print(f"🔄 Resend OTP request for: {email}")
        
        otp_record = otp_collection.find_one({"email": email})
        
        if not otp_record:
            print("❌ No pending verification found")
            return jsonify({"error": "No pending verification found"}), 400
        
        # Generate new OTP
        new_otp = str(random.randint(100000, 999999))
        
        # Update OTP record
        otp_collection.update_one(
            {"email": email},
            {"$set": {
                "otp": new_otp,
                "created_at": datetime.utcnow(),
                "expires_at": datetime.utcnow() + timedelta(minutes=10)
            }}
        )
        
        # Send OTP email
        email_sent = send_otp_email(email, new_otp, otp_record.get('name', 'User'))
        
        print(f"✅ New OTP sent to: {email}")
        return jsonify({"message": "New OTP sent to your email"}), 200
            
    except Exception as e:
        print(f"❌ Resend OTP error: {e}")
        return jsonify({"error": str(e)}), 500

@app.route('/api/auth/login', methods=['POST'])
def login():
    try:
        data = request.json
        print(f"Login attempt for: {data.get('email')}")
        user = users_collection.find_one({"email": data['email'], "password": data['password']})
        
        if not user:
            print("User not found or invalid password")
            return jsonify({"error": "Invalid credentials"}), 401
        
        print(f"Login successful for: {user['email']}")
        return jsonify({
            "message": "Login successful",
            "user": {
                "id": str(user['_id']),
                "name": user['name'],
                "email": user['email'],
                "fitnessGoal": user.get('fitnessGoal'),
                "profile": user.get('profile', {})
            }
        })
    except Exception as e:
        print(f"Login error: {e}")
        return jsonify({"error": str(e)}), 500

# --- Profile Endpoints ---
@app.route('/api/profile', methods=['GET'])
def get_profile():
    user_id = request.args.get('userId')
    if not user_id:
        return jsonify({"error": "User ID required"}), 400
    try:
        oid = ObjectId(user_id)
    except:
        oid = user_id
    user_doc = users_collection.find_one({"_id": oid}, {"_id": 0, "profile": 1, "name": 1, "email": 1})
    if not user_doc:
        return jsonify({"error": "User not found"}), 404
    return jsonify({"profile": user_doc.get("profile", {}), "name": user_doc.get("name", ""), "email": user_doc.get("email", "")})

@app.route('/api/profile', methods=['POST'])
def update_profile():
    data = request.json
    user_id = data.get('userId')
    if not user_id:
        return jsonify({"error": "User ID required"}), 400

    # Update profile fields
    profile_data = {
        "age": data.get('age'),
        "gender": data.get('gender'),
        "height": data.get('height'),
        "weight": data.get('weight'),
        "activityLevel": data.get('activityLevel'),
        "medicalConditions": data.get('medicalConditions', [])
    }
    
    # Handle ObjectId conversion safely
    try:
        oid = ObjectId(user_id)
    except:
        oid = user_id

    users_collection.update_one(
        {"_id": oid},
        {"$set": {"profile": profile_data}}
    )
    return jsonify({"message": "Profile updated", "profile": profile_data})

# --- Recommendation Endpoints ---
@app.route('/api/recommend', methods=['POST'])
def recommend():
    try:
        data = request.json
        user_id = data.get('userId')
        regenerate = data.get('regenerate', False)
        days = int(data.get('days', 7))

        # Return cached plan if exists and not regenerating
        if user_id and not regenerate:
            existing_plan = plans_collection.find_one({"userId": user_id})
            if existing_plan:
                return jsonify(existing_plan['plan'])

        # If ML model is unavailable, use progressive plan directly
        if not model:
            print("⚠️ ML model not loaded — using progressive plan fallback.")
            schedule = _build_progressive_plan(days, data.get('fitnessGoal', 'General Health'))
            generated_plan = {
                "recommendation": "Progressive Plan",
                "days": days,
                "schedule": schedule,
                "generatedAt": datetime.now().isoformat()
            }
            if user_id:
                plans_collection.update_one(
                    {"userId": user_id},
                    {"$set": {"plan": generated_plan, "updatedAt": datetime.now()}},
                    upsert=True
                )
            return jsonify(generated_plan)

        # Prepare Input for Model
        input_data = pd.DataFrame([{
            'Sex': data.get('sex', 'Male'), # Default fallback
            'Age': int(data.get('age', 25)),
            'Height': float(data.get('height', 170)),
            'Weight': float(data.get('weight', 70)),
            'Hypertension': data.get('hypertension', 'No'),
            'Diabetes': data.get('diabetes', 'No'),
            'BMI': float(data.get('weight', 70)) / ((float(data.get('height', 170))/100) ** 2),
            'Level': data.get('activityLevel', 'Beginner'),
            'Fitness Goal': data.get('fitnessGoal', 'Weight Loss'),
            'Fitness Type': data.get('fitnessType', 'Cardio')
        }])

        # Predict (Returns Recommendation Text)
        prediction = model.predict(input_data)[0]
        prediction_key = str(prediction).strip()
        print(f"Model Prediction: '{prediction}' (Key: '{prediction_key}')")
        
        # Look up Exercises and Equipment from the map
        mapped_data = RECOMMENDATION_MAP.get(prediction_key)
        
        if mapped_data:
            print("Match found in dataset.")
            exercises_str = mapped_data['exercises']
            equipment_str = mapped_data['equipment']
        else:
            print("NO match found in dataset. Using fallback.")
            exercises_str = "Squats, Push-ups, Lunges"
            equipment_str = "None"

        # --- OpenAI Integration ---
        try:
            print("Generating detailed plan with OpenAI...")
            prompt = f"""
            You are an expert fitness trainer. Create a {days}-day workout plan for a user with the following profile:
            - Goal: {data.get('fitnessGoal', 'General Fitness')}
            - Level: {data.get('activityLevel', 'Beginner')}
            - Recommended Focus: {prediction}
            - Available Equipment: {equipment_str}
            - Suggested Exercises (Reference): {exercises_str}

            For each day, provide a focus, a brief description, and a list of 3-5 exercises.
            For each exercise, provide:
            - Name
            - Equipment needed (be specific based on available equipment)
            - Instructions (sets, reps, or duration)

            Format the output as a valid JSON object with the following structure:
            {{
                "schedule": [
                    {{
                        "day": 1,
                        "focus": "...",
                        "description": "...",
                        "exercises": [
                            {{
                                "name": "...",
                                "equipment": "...",
                                "instructions": "..."
                            }}
                        ]
                    }}
                ]
            }}
            Ensure every 7th day is a "Rest & Recovery" day.
            """

            completion = openai_client.chat.completions.create(
                model="gpt-3.5-turbo",
                messages=[
                    {"role": "system", "content": "You are a helpful fitness assistant that outputs JSON."},
                    {"role": "user", "content": prompt}
                ],
                response_format={"type": "json_object"}
            )
            
            llm_response = json.loads(completion.choices[0].message.content)
            schedule = llm_response.get('schedule', [])
            
            # Post-process to add images
            for day_plan in schedule:
                diff_key = _get_day_difficulty(day_plan.get('day', 1))
                day_plan['completed']       = False
                day_plan['difficulty']      = diff_key
                day_plan['difficultyLabel'] = DIFF_LABELS.get(diff_key, '🟢 Beginner')
                if day_plan.get('focus') == "Rest & Recovery":
                    day_plan['isRestDay'] = True
                    day_plan['difficulty'] = 'rest'
                    day_plan['difficultyLabel'] = '🛌 Rest Day'

                for ex in day_plan.get('exercises', []):
                    ex_name     = ex.get('name', '')
                    search_term = ex_name.split()[0] if ex_name.split() else 'Cardio'
                    ex['image'] = EXERCISE_IMAGES.get(ex_name, EXERCISE_IMAGES.get(search_term, '/exercises/cardio.gif'))
                    if 'sets'            not in ex: ex['sets']            = 3
                    if 'reps'            not in ex: ex['reps']            = '12'
                    if 'rest_seconds'    not in ex: ex['rest_seconds']    = 60
                    if 'calories_per_rep'not in ex: ex['calories_per_rep']= 0.6
                    if 'difficulty'      not in ex: ex['difficulty']      = diff_key.capitalize()
                    ex['instructions'] = f"{ex['sets']} sets × {ex['reps']} reps | Rest: {ex['rest_seconds']}s"


            print("OpenAI plan generated successfully.")

        except Exception as ai_error:
            print(f"OpenAI Error: {ai_error}. Using progressive plan fallback.")
            schedule = _build_progressive_plan(days, data.get('fitnessGoal', 'General Health'))

        generated_plan = {
            "recommendation": prediction,
            "days": days,
            "schedule": schedule,
            "generatedAt": datetime.now().isoformat()
        }

        # Save to DB
        if user_id:
            plans_collection.update_one(
                {"userId": user_id},
                {"$set": {"plan": generated_plan, "updatedAt": datetime.now()}},
                upsert=True
            )

        return jsonify(generated_plan)

    except Exception as e:
        print(e)
        return jsonify({"error": str(e)}), 400

@app.route('/api/plan', methods=['GET'])
def get_plan():
    user_id = request.args.get('userId')
    if not user_id:
        return jsonify({"error": "User ID required"}), 400
    try:
        plan_doc = plans_collection.find_one({"userId": user_id}, {"_id": 0})
        if plan_doc and plan_doc.get('plan'):
            # Sanitize through NpEncoder to handle any numpy/ObjectId remnants
            safe = json.loads(json.dumps(plan_doc['plan'], cls=NpEncoder))
            return jsonify(safe)
        return jsonify(None)
    except Exception as e:
        print(f"❌ get_plan error: {e}")
        return jsonify({"error": str(e)}), 500

# --- Stats Endpoints ---
@app.route('/api/stats', methods=['GET'])
def get_stats():
    user_id = request.args.get('userId')
    if not user_id:
        return jsonify({"error": "User ID required"}), 400
    
    # Handle ObjectId conversion safely
    try:
        oid = ObjectId(user_id)
    except:
        oid = user_id

    user = users_collection.find_one({"_id": oid})
    if not user:
        return jsonify({"error": "User not found"}), 404
    
    stats = user.get('stats', {
        "workoutsCompleted": 0,
        "caloriesBurned": 0,
        "activeMinutes": 0,
        "streak": 0
    })
    
    return jsonify(stats)

@app.route('/api/stats/update', methods=['POST'])
def update_stats():
    data = request.json
    user_id  = data.get('userId')
    calories = int(data.get('calories', 0))
    minutes  = int(data.get('minutes', 0))
    sets     = int(data.get('sets', 0))
    reps     = int(data.get('reps', 0))
    day_num  = int(data.get('dayNum', 0))

    if not user_id:
        return jsonify({"error": "User ID required"}), 400

    try:
        oid = ObjectId(user_id)
    except:
        oid = user_id

    today     = datetime.now().strftime('%Y-%m-%d')
    yesterday = (datetime.now() - timedelta(days=1)).strftime('%Y-%m-%d')

    user_doc = users_collection.find_one({"_id": oid})
    cur_stats = user_doc.get('stats', {}) if user_doc else {}
    last_date = cur_stats.get('lastWorkoutDate', '')
    streak    = cur_stats.get('streak', 0)

    if last_date == today:         new_streak = streak
    elif last_date == yesterday:   new_streak = streak + 1
    else:                          new_streak = 1

    users_collection.update_one(
        {"_id": oid},
        {
            "$inc": {
                "stats.workoutsCompleted": 1,
                "stats.caloriesBurned": calories,
                "stats.activeMinutes": minutes,
                "stats.totalSets": sets,
                "stats.totalReps": reps,
            },
            "$set": {
                "stats.streak": new_streak,
                "stats.lastWorkoutDate": today,
            },
            "$push": {
                "stats.weeklyLog": {
                    "$each": [{"date": today, "calories": calories, "minutes": minutes, "sets": sets, "reps": reps}],
                    "$slice": -60
                }
            }
        }
    )

    # Mark plan day as completed
    if day_num:
        plans_collection.update_one(
            {"userId": user_id, "plan.schedule.day": day_num},
            {"$set": {"plan.schedule.$.completed": True}}
        )

    return jsonify({"message": "Stats updated", "streak": new_streak})


@app.route('/api/stats/weekly', methods=['GET'])
def get_weekly_stats():
    user_id = request.args.get('userId')
    if not user_id:
        return jsonify({"error": "User ID required"}), 400
    try:
        oid = ObjectId(user_id)
    except:
        oid = user_id

    user_doc = users_collection.find_one({"_id": oid})
    if not user_doc:
        return jsonify({"error": "User not found"}), 404

    weekly_log = user_doc.get('stats', {}).get('weeklyLog', [])
    today = datetime.now()
    result = []
    for i in range(6, -1, -1):
        day    = today - timedelta(days=i)
        d_str  = day.strftime('%Y-%m-%d')
        d_name = day.strftime('%a')
        entries     = [e for e in weekly_log if e.get('date') == d_str]
        total_cal   = sum(e.get('calories', 0) for e in entries)
        total_min   = sum(e.get('minutes', 0)  for e in entries)
        result.append({"name": d_name, "date": d_str, "calories": total_cal, "duration": total_min})
    return jsonify(result)


# --- Wellness Endpoints ---
wellness_collection = db['wellness_activities']

@app.route('/api/wellness/log', methods=['POST'])
def log_wellness():
    try:
        data = request.json
        user_id = data.get('userId')
        if not user_id:
            return jsonify({"error": "User ID required"}), 400

        activity = {
            "userId": user_id,
            "moodScore": data.get('moodScore', 5),
            "note": data.get('note', ''),
            "activityType": data.get('activityType', 'mood_check'),
            "sleepHours": data.get('sleepHours'),
            "sleepQuality": data.get('sleepQuality'),
            "stressLevel": data.get('stressLevel'),
            "loggedAt": datetime.utcnow().isoformat()
        }

        result = wellness_collection.insert_one(activity)
        print(f"✅ Wellness activity logged for user: {user_id}")
        return jsonify({"message": "Wellness activity logged", "id": str(result.inserted_id)}), 201

    except Exception as e:
        print(f"❌ Wellness log error: {e}")
        return jsonify({"error": str(e)}), 500


@app.route('/api/wellness/history', methods=['GET'])
def get_wellness_history():
    try:
        user_id = request.args.get('userId')
        if not user_id:
            return jsonify({"error": "User ID required"}), 400

        records = list(
            wellness_collection.find({"userId": user_id}, {"_id": 0})
            .sort("loggedAt", -1)
            .limit(10)
        )
        return jsonify(records)

    except Exception as e:
        print(f"❌ Wellness history error: {e}")
        return jsonify({"error": str(e)}), 500


@app.route('/api/wellness/stats', methods=['GET'])
def get_wellness_stats():
    try:
        user_id = request.args.get('userId')
        if not user_id:
            return jsonify({"error": "User ID required"}), 400

        records = list(
            wellness_collection.find({"userId": user_id}, {"_id": 0})
            .sort("loggedAt", -1)
            .limit(30)
        )

        # Build 7-day trend
        from collections import defaultdict
        day_data = defaultdict(lambda: {"moods": [], "sleeps": [], "stresses": [], "date": ""})
        for r in records:
            try:
                dt = datetime.fromisoformat(r["loggedAt"])
                day_key = dt.strftime("%a")
                day_data[day_key]["date"] = dt.strftime("%b %d")
                if r.get("moodScore") is not None:
                    day_data[day_key]["moods"].append(r["moodScore"])
                if r.get("sleepHours") is not None:
                    day_data[day_key]["sleeps"].append(r["sleepHours"])
                if r.get("stressLevel") is not None:
                    day_data[day_key]["stresses"].append(r["stressLevel"])
            except:
                pass

        trend = []
        for day_name, vals in day_data.items():
            trend.append({
                "name": day_name,
                "mood": round(sum(vals["moods"]) / len(vals["moods"]), 1) if vals["moods"] else None,
                "sleep": round(sum(vals["sleeps"]) / len(vals["sleeps"]), 1) if vals["sleeps"] else None,
                "stress": round(sum(vals["stresses"]) / len(vals["stresses"]), 1) if vals["stresses"] else None,
            })

        # Overall averages
        all_moods = [r["moodScore"] for r in records if r.get("moodScore") is not None]
        all_sleeps = [r["sleepHours"] for r in records if r.get("sleepHours") is not None]
        all_stresses = [r["stressLevel"] for r in records if r.get("stressLevel") is not None]

        # Streak: consecutive days with at least one log
        streak = 0
        if records:
            logged_dates = set()
            for r in records:
                try:
                    logged_dates.add(datetime.fromisoformat(r["loggedAt"]).date())
                except:
                    pass
            check = datetime.utcnow().date()
            while check in logged_dates:
                streak += 1
                check -= timedelta(days=1)

        return jsonify({
            "avgMood": round(sum(all_moods) / len(all_moods), 1) if all_moods else 0,
            "avgSleep": round(sum(all_sleeps) / len(all_sleeps), 1) if all_sleeps else 0,
            "avgStress": round(sum(all_stresses) / len(all_stresses), 1) if all_stresses else 0,
            "streak": streak,
            "totalLogs": len(records),
            "trend": trend[-7:],
        })

    except Exception as e:
        print(f"❌ Wellness stats error: {e}")
        return jsonify({"error": str(e)}), 500


@app.route('/api/wellness/chat', methods=['POST'])
def wellness_chat():
    try:
        data = request.json
        user_message = data.get('message', '')
        conversation_history = data.get('history', [])
        user_id = data.get('userId')

        if not user_message:
            return jsonify({"error": "Message is required"}), 400

        # Gather rich user context for personal analysis
        context_parts = []
        profile = {}
        stats = {}
        if user_id:
            try:
                oid = ObjectId(user_id)
            except:
                oid = user_id
            try:
                user_doc = users_collection.find_one({"_id": oid})
            except Exception as _ude:
                print(f"⚠️ Chat context: user_doc skipped ({_ude})")
                user_doc = None
            if user_doc:
                stats = user_doc.get('stats', {})
                profile = user_doc.get('profile', {})
                name = user_doc.get('name', 'User')
                age = profile.get('age', '?')
                gender = profile.get('gender', '?')
                weight = profile.get('weight')
                height = profile.get('height')
                activity = profile.get('activityLevel', '?')
                fitness_goal = profile.get('fitnessGoal', profile.get('goal', '?'))

                # BMI calculation
                bmi_str = "N/A"
                bmi_category = ""
                if weight and height:
                    try:
                        w = float(weight)
                        h = float(height) / 100  # cm to m
                        bmi = round(w / (h * h), 1)
                        if bmi < 18.5:
                            bmi_category = "Underweight"
                        elif bmi < 25:
                            bmi_category = "Normal weight"
                        elif bmi < 30:
                            bmi_category = "Overweight"
                        else:
                            bmi_category = "Obese"
                        bmi_str = f"{bmi} ({bmi_category})"
                    except:
                        pass

                context_parts.append(f"""=== USER PROFILE ===
Name: {name}
Age: {age} | Gender: {gender}
Weight: {weight}kg | Height: {height}cm
BMI: {bmi_str}
Activity Level: {activity}
Fitness Goal: {fitness_goal}""")

                workouts_done = stats.get('workoutsCompleted', 0)
                cal_burned = stats.get('caloriesBurned', 0)
                active_min = stats.get('activeMinutes', 0)
                streak = stats.get('streak', 0)
                week_log = stats.get('weeklyLog', [])
                total_reps = stats.get('totalReps', 0)
                total_sets = stats.get('totalSets', 0)
                context_parts.append(f"""=== WORKOUT STATS ===
Workouts Completed: {workouts_done}
Total Calories Burned: {cal_burned} kcal
Active Minutes: {active_min} min
Current Streak: {streak} days
Total Sets Done: {total_sets} | Total Reps Done: {total_reps}""")

                if week_log:
                    week_summary = ", ".join([
                        f"{d.get('date','?')}: {d.get('calories',0)} kcal/{d.get('duration',0)}min"
                        for d in week_log[-7:]
                    ])
                    context_parts.append(f"Weekly activity (last 7 days): {week_summary}")

            # Current workout plan
            try:
                plan_doc = plans_collection.find_one({"userId": user_id}, {"_id": 0})
            except Exception as _pe:
                print(f"⚠️ Chat context: plan skipped ({_pe})")
                plan_doc = None
            if plan_doc and plan_doc.get('plan'):
                raw_plan = plan_doc['plan']
                # plan is stored as {"schedule": [...days...], "recommendation": ..., ...}
                if isinstance(raw_plan, dict):
                    plan_days = raw_plan.get('schedule', raw_plan.get('days_list', list(raw_plan.values()) if all(isinstance(v, dict) for v in raw_plan.values()) else []))
                else:
                    plan_days = raw_plan
                if not isinstance(plan_days, list):
                    plan_days = []
                days_info = []
                for d in plan_days[:7]:
                    day_num = d.get('day', '?')
                    focus = d.get('focus', '?')
                    exs = d.get('exercises', [])
                    ex_details = []
                    for e in exs[:6]:
                        ex_name = e.get('name', '?')
                        sets = e.get('sets', '')
                        reps = e.get('reps', '')
                        diff = e.get('difficulty', '')
                        ex_details.append(f"{ex_name} ({sets}x{reps}, {diff})" if sets else ex_name)
                    completed = "✅ DONE" if d.get('completed') else "⬜ Pending"
                    days_info.append(f"Day {day_num} [{focus}] {completed}: {', '.join(ex_details)}")
                context_parts.append("=== CURRENT WORKOUT PLAN ===\n" + "\n".join(days_info))

            # Recent mood/sleep/stress history
            try:
                wellness_logs = list(wellness_collection.find(
                    {"userId": user_id}, {"_id": 0}
                ).sort("loggedAt", -1).limit(7))
            except Exception as _we:
                print(f"⚠️ Chat context: wellness skipped ({_we})")
                wellness_logs = []
            if wellness_logs:
                mood_scores = [l.get('moodScore', 0) for l in wellness_logs if l.get('moodScore')]
                sleep_vals = [l.get('sleepHours', 0) for l in wellness_logs if l.get('sleepHours')]
                stress_vals = [l.get('stressLevel', 0) for l in wellness_logs if l.get('stressLevel')]
                avg_mood = round(sum(mood_scores)/len(mood_scores), 1) if mood_scores else 'N/A'
                avg_sleep = round(sum(sleep_vals)/len(sleep_vals), 1) if sleep_vals else 'N/A'
                avg_stress = round(sum(stress_vals)/len(stress_vals), 1) if stress_vals else 'N/A'
                context_parts.append(f"""=== WELLNESS TRENDS (last 7 logs) ===
Avg Mood: {avg_mood}/10 | Avg Sleep: {avg_sleep}hrs | Avg Stress: {avg_stress}/10
Mood scores: {mood_scores}
Sleep (hrs): {sleep_vals}
Stress scores: {stress_vals}""")

            # Current nutrition plan
            try:
                nutr_plan = nutrition_collection.find_one({"userId": user_id})
            except Exception as _ne:
                print(f"⚠️ Chat context: nutrition skipped ({_ne})")
                nutr_plan = None
            if nutr_plan and nutr_plan.get('plan'):
                totals = nutr_plan['plan'].get('totals', {})
                meal_summary = ""
                meals_today = nutr_plan['plan'].get('days', [])
                if isinstance(meals_today, list) and meals_today:
                    day1 = meals_today[0]
                    if isinstance(day1, dict):
                        meal_names = [m.get('meal', '') for m in day1.get('meals', [])[:4]]
                        if meal_names:
                            meal_summary = f"\nDay 1 meals: {', '.join(meal_names)}"
                context_parts.append(f"""=== NUTRITION PLAN ===
Daily Target: {totals.get('calories',0)} kcal
Protein: {totals.get('protein_g',0)}g | Carbs: {totals.get('carbs_g',0)}g | Fat: {totals.get('fat_g',0)}g{meal_summary}""")

        user_context = "\n\n".join(context_parts) if context_parts else "No user data available yet — user may not have completed their profile."

        system_prompt = f"""You are CareWell AI — a personal health & fitness analyst and wellness coach for a Pakistani/Indian fitness app.

You have FULL access to the user's health data shown below. When the user asks about their stats, BMI, workouts, exercises, nutrition, sleep, stress, or any personal health data — answer SPECIFICALLY using their actual numbers. Do NOT give generic answers when real data is available.

You can:
- Calculate and explain BMI, what it means, and how to improve it
- Analyze their workout plan day-by-day and explain every exercise
- Show their weekly calorie burn and active minutes progress
- Compare their wellness trends (mood, sleep, stress over time)
- Give personalized diet advice based on their goal and nutrition plan
- Motivate them based on their streak and completed workouts
- Identify weak areas and suggest targeted improvements

{user_context}

Response style:
- Be direct and data-driven when answering stats questions (use their actual numbers)
- Use bullet points or short numbered lists for clarity when listing data
- Keep it warm and encouraging, not clinical
- Never diagnose medical conditions — always suggest a doctor for serious concerns
- Always reference their actual values (e.g. "Your BMI is 24.3 which is Normal weight — great job!")"""

        try:
            if GEMINI_AVAILABLE and os.getenv("GEMINI_API_KEY"):
                from google.genai import types as genai_types
                contents = []
                for msg in conversation_history[-10:]:
                    role = 'user' if msg['role'] == 'user' else 'model'
                    contents.append(genai_types.Content(role=role, parts=[genai_types.Part(text=msg['content'])]))
                full_prompt = f"System instructions: {system_prompt}\n\nUser message: {user_message}"
                contents.append(genai_types.Content(role='user', parts=[genai_types.Part(text=full_prompt)]))
                response = _gemini_client.models.generate_content(
                    model='gemini-1.5-flash',
                    contents=contents
                )
                reply = response.text
                print("✅ Used Gemini for response")
            else:
                raise Exception("Gemini not configured")
        except Exception as gemini_err:
            print(f"⚠️ Gemini unavailable, using OpenAI: {gemini_err}")
            messages = [{"role": "system", "content": system_prompt}]
            for msg in conversation_history[-10:]:
                messages.append({"role": msg['role'], "content": msg['content']})
            messages.append({"role": "user", "content": user_message})
            completion = openai_client.chat.completions.create(
                model="gpt-3.5-turbo", messages=messages, max_tokens=300, temperature=0.7
            )
            reply = completion.choices[0].message.content

        print(f"✅ Wellness chat response generated for user: {user_id}")
        return jsonify({"reply": reply})

    except Exception as e:
        print(f"❌ Wellness chat error: {e}")
        return jsonify({"error": str(e)}), 500


# --- Nutrition Endpoints ---

def calculate_daily_calories(weight, height, age, gender, activity_level, goal):
    if gender.lower() in ['male', 'm']:
        bmr = 10 * weight + 6.25 * height - 5 * age + 5
    else:
        bmr = 10 * weight + 6.25 * height - 5 * age - 161
    multipliers = {'sedentary': 1.2, 'light': 1.375, 'moderate': 1.55, 'active': 1.725, 'very_active': 1.9}
    tdee = bmr * multipliers.get(activity_level.lower(), 1.55)
    goal_lower = goal.lower().replace(' ', '_')
    if 'loss' in goal_lower or 'lose' in goal_lower:
        return int(tdee - 500)   # Calorie deficit for weight loss
    elif 'muscle' in goal_lower or 'build' in goal_lower:
        return int(tdee + 200)   # Moderate surplus for muscle gain
    elif 'weight_gain' in goal_lower or 'gain_weight' in goal_lower:
        return int(tdee + 400)   # Higher surplus for weight gain
    elif 'stress' in goal_lower:
        return int(tdee)          # Maintenance calories for stress relief
    else:
        return int(tdee)          # Maintenance for general health


def _generate_one_day(filtered, daily_cals, goal, used_foods=None):
    """Generate meals for a single day, avoiding foods used on previous days.
    Scales serving sizes so total calories match the daily target."""
    import numpy as np
    if used_foods is None:
        used_foods = set()

    goal_lower = goal.lower()

    # Per-goal calorie caps per single food item (prevents e.g. 800-cal food in weight-loss plan)
    # Weight loss → light items preferred; muscle/weight gain → heavier items allowed
    CAL_CAPS = {
        'loss':   {'Breakfast': 400, 'Lunch': 550, 'Snack': 250, 'Dinner': 500},
        'muscle': {'Breakfast': 700, 'Lunch': 900, 'Snack': 400, 'Dinner': 800},
        'weight_gain': {'Breakfast': 700, 'Lunch': 900, 'Snack': 400, 'Dinner': 800},
        'default': {'Breakfast': 600, 'Lunch': 800, 'Snack': 350, 'Dinner': 700},
    }
    if 'loss' in goal_lower or 'lose' in goal_lower:
        caps = CAL_CAPS['loss']
    elif 'muscle' in goal_lower or 'build' in goal_lower:
        caps = CAL_CAPS['muscle']
    elif 'weight_gain' in goal_lower or 'gain_weight' in goal_lower:
        caps = CAL_CAPS['weight_gain']
    else:
        caps = CAL_CAPS['default']

    cal_dist = {'Breakfast': 0.25, 'Lunch': 0.35, 'Snack': 0.10, 'Dinner': 0.30}
    meals = []
    total_cals = total_protein = total_carbs = total_fat = total_fiber = 0
    day_foods = set()

    for meal_time, fraction in cal_dist.items():
        target_cal = daily_cals * fraction

        # Filter to appropriate meal time
        meal_options = filtered[
            (filtered['meal_time'].str.contains(meal_time, case=False, na=False)) |
            (filtered['meal_time'].str.contains('Any', case=False, na=False))
        ]
        if len(meal_options) < 3:
            meal_options = filtered

        # Enforce per-goal calorie cap on individual food items
        cap = caps[meal_time]
        capped = meal_options[meal_options['calories_per_serving'] <= cap]
        if len(capped) >= 3:
            meal_options = capped

        # Prefer foods not used recently for variety
        fresh_options = meal_options[~meal_options['food_name'].isin(used_foods)]
        pool = fresh_options if len(fresh_options) >= 3 else meal_options

        # Pick the food whose base calories are closest to the target fraction
        cal_diff = abs(pool['calories_per_serving'] - target_cal)
        top_indices = cal_diff.nsmallest(10).index
        chosen_idx = np.random.choice(top_indices)
        food = pool.loc[chosen_idx]
        day_foods.add(food['food_name'])

        # Scale serving to match target calories (clamped to 0.5x – 2.5x for realism)
        base_cal = float(food['calories_per_serving'])
        scale = target_cal / base_cal if base_cal > 0 else 1.0
        scale = round(max(0.5, min(scale, 2.5)), 2)

        scaled_cal    = round(base_cal * scale)
        scaled_protein = round(float(food['protein_g']) * scale, 1)
        scaled_carbs   = round(float(food['carbs_g'])  * scale, 1)
        scaled_fat     = round(float(food['fat_g'])    * scale, 1)
        scaled_fiber   = round(float(food['fiber_g'])  * scale, 1)

        # Build a readable serving label
        serving_label = str(food['serving_size'])
        if scale != 1.0:
            serving_label = f"{serving_label} ×{scale}"

        meals.append({
            'meal_type':  meal_time,
            'food_name':  str(food['food_name']),
            'category':   str(food['category']),
            'calories':   scaled_cal,
            'protein_g':  scaled_protein,
            'carbs_g':    scaled_carbs,
            'fat_g':      scaled_fat,
            'fiber_g':    scaled_fiber,
            'serving_size': serving_label,
            'diet_type':  str(food['diet_type']),
            'region':     str(food['region']),
        })
        total_cals    += scaled_cal
        total_protein += scaled_protein
        total_carbs   += scaled_carbs
        total_fat     += scaled_fat
        total_fiber   += scaled_fiber

    return {
        'meals': meals,
        'totals': {
            'calories': int(total_cals),
            'protein_g': round(total_protein, 1),
            'carbs_g': round(total_carbs, 1),
            'fat_g': round(total_fat, 1),
            'fiber_g': round(total_fiber, 1),
        }
    }, day_foods


@app.route('/api/nutrition/plan', methods=['POST'])
def get_nutrition_plan():
    try:
        data = request.json
        user_id = data.get('userId')
        regenerate = data.get('regenerate', False)
        days = int(data.get('days', 1))  # 1, 3, 7, 30 or custom
        days = max(1, min(days, 30))     # clamp between 1–30

        # Check existing plan (cache key includes days)
        cache_key = f"{user_id}_{days}"
        if user_id and not regenerate:
            existing = nutrition_collection.find_one({"cacheKey": cache_key})
            if existing:
                return jsonify(existing['plan'])

        # Profile
        weight = float(data.get('weight', 70))
        height = float(data.get('height', 170))
        age = int(data.get('age', 25))
        gender = data.get('gender', 'male')
        activity = data.get('activityLevel', 'moderate')
        goal = data.get('fitnessGoal', 'General Health')
        diet_type = data.get('dietType', 'any')
        conditions = data.get('conditions', [])

        daily_cals = calculate_daily_calories(weight, height, age, gender, activity, goal)

        if nutrition_df is None:
            return jsonify({"error": "Nutrition model not loaded"}), 500

        # Filter dataset by diet + goal + conditions
        filtered = nutrition_df.copy()
        if diet_type.lower() == 'veg':
            filtered = filtered[filtered['diet_type'] == 'veg']
        if 'diabetes' in [c.lower() for c in conditions]:
            filtered = filtered[filtered['suitable_for_diabetes'] == 1]
        if 'hypertension' in [c.lower() for c in conditions]:
            filtered = filtered[filtered['suitable_for_hypertension'] == 1]

        goal_lower = goal.lower().replace(' ', '_')
        if 'loss' in goal_lower or 'lose' in goal_lower:
            filtered = filtered[filtered['suitable_for_weight_loss'] == 1]
        elif 'muscle' in goal_lower or 'build' in goal_lower:
            filtered = filtered[filtered['suitable_for_muscle_gain'] == 1]
        elif 'weight_gain' in goal_lower or 'gain_weight' in goal_lower:
            filtered = filtered[filtered['suitable_for_weight_gain'] == 1]
        elif 'stress' in goal_lower:
            filtered = filtered[filtered['suitable_for_stress_relief'] == 1]
        elif 'general' in goal_lower or 'health' in goal_lower:
            filtered = filtered[filtered['suitable_for_general_health'] == 1]

        if len(filtered) < 10:
            filtered = nutrition_df[nutrition_df['is_healthy'] == 1]
            if diet_type.lower() == 'veg':
                filtered = filtered[filtered['diet_type'] == 'veg']

        # Generate N-day plan with variety (rolling window of used foods)
        day_plans = []
        used_window = set()
        base_date = datetime.now()

        for day_num in range(1, days + 1):
            day_data, day_foods = _generate_one_day(filtered, daily_cals, goal, used_window)
            day_date = (base_date + timedelta(days=day_num - 1)).strftime('%Y-%m-%d')
            day_label = (base_date + timedelta(days=day_num - 1)).strftime('%A, %b %d')
            day_plans.append({
                'day': day_num,
                'date': day_date,
                'label': day_label,
                **day_data,
            })
            # Keep rolling window of last 3 days to prevent repeats
            used_window.update(day_foods)
            if day_num % 3 == 0:
                used_window.clear()

        # Goal tips
        goal_tips = {
            'weight_loss': 'Eat high-protein desi foods like daal, chicken tikka, and raita to stay full while in a calorie deficit.',
            'weight_gain': 'Include ghee, lassi, whole grain parathas, and calorie-dense dals to hit your surplus.',
            'muscle_gain': 'Prioritize protein-rich meals — eggs, paneer, chicken, daal — spread across all 4 meals.',
            'general_health': 'Eat a variety of colorful vegetables, dals, and whole grains for balanced nutrition.',
            'stress_relief': 'Warm milk, oats, bananas, and daal are proven stress-busting comfort foods.',
        }
        tip_key = next((k for k in goal_tips if k in goal_lower), 'general_health')

        plan = {
            'days': days,
            'day_plans': day_plans,
            'daily_target': daily_cals,
            'goal': goal,
            'diet_type': diet_type,
            'tip': goal_tips[tip_key],
            'generatedAt': datetime.now().isoformat(),
        }

        # Sanitize: convert all numpy types to native Python (required for MongoDB BSON + JSON)
        plan = json.loads(json.dumps(plan, cls=NpEncoder))

        # Save with cache key
        if user_id:
            nutrition_collection.update_one(
                {"cacheKey": cache_key},
                {"$set": {"cacheKey": cache_key, "userId": user_id, "plan": plan, "updatedAt": datetime.now()}},
                upsert=True
            )

        return jsonify(plan)

    except Exception as e:
        print(f"❌ Nutrition plan error: {e}")
        import traceback; traceback.print_exc()
        return jsonify({"error": str(e)}), 500


@app.route('/api/nutrition/foods', methods=['GET'])
def get_nutrition_foods():
    try:
        if nutrition_df is None:
            return jsonify({"error": "Nutrition data not loaded"}), 500

        category = request.args.get('category', '')
        diet_type = request.args.get('dietType', '')
        search = request.args.get('search', '')

        filtered = nutrition_df.copy()
        if category:
            filtered = filtered[filtered['category'].str.lower() == category.lower()]
        if diet_type:
            filtered = filtered[filtered['diet_type'].str.lower() == diet_type.lower()]
        if search:
            filtered = filtered[filtered['food_name'].str.contains(search, case=False, na=False)]

        foods = json.loads(json.dumps(filtered.head(50).to_dict('records'), cls=NpEncoder))
        categories = [str(c) for c in nutrition_df['category'].unique().tolist()]

        return jsonify({"foods": foods, "categories": categories, "total": len(filtered)})

    except Exception as e:
        print(f"❌ Nutrition foods error: {e}")
        return jsonify({"error": str(e)}), 500


if __name__ == '__main__':
    app.run(debug=False, port=5001)
