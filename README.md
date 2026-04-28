# 🏃 CareWell AI — AI-Powered Fitness & Wellness Platform

A comprehensive full-stack web application combining **real-time exercise tracking with computer vision**, **personalized ML-based workout plans**, **AI chatbot wellness support**, and **intelligent nutrition recommendations** for holistic health management.

**For FYP (Final Year Project) — BS Computer Science**

---

## 📋 Table of Contents

1. [🎯 Project Overview](#-project-overview)
2. [✨ Key Features](#-key-features)
3. [🏗️ System Architecture](#️-system-architecture)
4. [📚 Technology Stack](#-technology-stack)
5. [⚙️ Installation & Setup](#️-installation--setup)
6. [🚀 Running the Project](#-running-the-project)
7. [📁 Project Structure](#-project-structure)
8. [🔌 API Endpoints](#-api-endpoints)
9. [🤖 ML Models & Algorithms](#-ml-models--algorithms)
10. [📊 Database Schema](#-database-schema)
11. [🎨 UI/UX Design](#-uiux-design)
12. [🔑 Key Innovations](#-key-innovations)
13. [🐛 Known Limitations](#-known-limitations)
14. [📝 License](#-license)

---

## 🎯 Project Overview

**CareWell AI** addresses the critical need for a holistic, AI-driven fitness and wellness platform that goes beyond simple workout tracking. By combining cutting-edge technologies like **MediaPipe pose detection**, **machine learning**, and **generative AI**, the platform provides:

- **Real-time exercise form correction** using computer vision
- **Intelligent personalized workout plans** based on user profile and ML predictions
- **Context-aware AI wellness chatbot** with user data integration
- **Nutrition optimization** using Pakistani/Indian food datasets with KNN similarity matching
- **Comprehensive progress tracking** with streak management and trend analysis

### 🎯 Problem Statement

Existing fitness apps lack:
1. **Real-time form feedback** during exercises
2. **True personalization** beyond basic user preferences
3. **Holistic wellness tracking** (mood + exercise + nutrition together)
4. **Cultural dietary support** (Pakistani/Indian cuisines)
5. **Intelligent conversational guidance** using live user data

### ✅ Solution

CareWell AI integrates all these elements into a single, cohesive platform with an intuitive React-based UI, Flask backend, and multiple AI/ML components working in harmony.

---

## ✨ Key Features

### 🔐 Authentication & Profile Management
- **Email-based OTP verification** (6-digit code, 10-minute expiry)
- **Secure user profiles** with health metrics (age, weight, height, activity level)
- **Live BMI calculation** with color-coded health zones
- **Persistent sessions** using AuthContext + localStorage

### 💪 Workout Planning (ML-Powered)
- **scikit-learn classifier** predicts user fitness category based on profile
- **OpenAI GPT-3.5-Turbo** generates detailed N-day workout schedules in JSON
- **Offline fallback** with progressive difficulty scaling (Week 1: Beginner → Week 2: Intermediate → Week 3+: Advanced)
- **9 exercise types supported**: Squats, Push-ups, Lunges, Deadlifts, Overhead Press, Jumping Jacks, High Knees, Mountain Climbers, Burpees
- **Rest day scheduling** every 7th day
- **Exercise GIFs & difficulty badges** for user guidance

### 🎥 Real-Time Exercise Tracking (Computer Vision)
- **MediaPipe BlazePose** with 33 body landmarks
- **Browser-side processing** (WASM, no server overhead, ~30 fps)
- **Joint angle calculation** using trigonometry (Law of Cosines via Math.atan2)
- **Automatic rep counting** with phase detection (up ↔ down transitions)
- **Live form feedback** overlaid on canvas:
  - ✅ "Great squat depth! Push through heels."
  - ⚠️ "Keep back straight! Chest up."
  - 🔄 "Lower chest to ground."
- **Mirrored camera feed** for natural user experience
- **Session stats collection** (calories, duration, reps, sets)
- **Day completion marking** with streak updates

### 🥗 Nutrition Optimization
- **Mifflin-St Jeor BMR formula** for personalized calorie targets
- **Activity multiplier adjustments** (sedentary to very active)
- **Goal-based calorie modification**: −500 (weight loss), +200 (muscle gain), +400 (bulk)
- **KNN k=5 food similarity matching** using Euclidean distance
- **1,565 Pakistani/Indian food items** in dataset with macros (P/C/F/Fiber)
- **Intelligent meal distribution**:
  - Breakfast: 25% of daily calories
  - Lunch: 35%
  - Snack: 10%
  - Dinner: 30%
- **Dietary restrictions support** (vegetarian/non-vegetarian, diabetes, hypertension flags)
- **Meal plans saved to MongoDB** for historical tracking

### 💬 AI Wellness Chatbot
- **Google Gemini 1.5 Flash** (primary) + **OpenAI GPT-3.5-Turbo** (fallback)
- **Full context injection** into system prompt:
  - User profile (BMI, age, weight, height)
  - Workout stats (streak, calories, completed exercises)
  - Full 7-day plan with exercise details
  - Wellness history (mood, sleep, stress)
  - Nutrition macros
- **Conversational UI** with message history (last 10 messages)
- **Personalized, data-driven responses**
  - "Your BMI is 24.3 (Normal weight). Your 5-day streak is going strong! Push-ups Day 3 were completed."
  - "Based on your mood trend (avg 7.2/10), try adding yoga on rest days."

### 📊 Dashboard & Analytics
- **Stat cards**: Total workouts, calories, active minutes, current streak 🔥
- **Recharts bar chart**: 7-day calorie breakdown (Mon–Sun)
- **Activity feed**: Last 60 workout entries with timestamps
- **Streak logic**:
  - Same day: no change
  - Previous day: streak +1
  - Gap > 1 day: streak resets
- **MongoDB aggregation** via $inc and $push operators

### 😴 Wellness Tracking
- **Mood logging** (1-10 slider)
- **Sleep hours + quality** tracking
- **Stress level notes**
- **7-day trend analysis** with averages
- **Historical wellness_activities collection** in MongoDB

### 🎨 Theming & Layout
- **Dark/Light mode toggle** using MUI ThemeProvider
- **Responsive Sidebar** with navigation
- **Auth vs Main layout** context-aware rendering
- **Color palette**: Teal (#2A9D8F), Dark Blue (#264653), Orange (#F4A261)
- **Typography**: Inter (body), Outfit (headings)

---

## 🏗️ System Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    🖥️ FRONTEND (React 18 + Vite)            │
├─────────────────────────────────────────────────────────────┤
│  • App.jsx (Main router setup)                              │
│  • AuthContext + ThemeContext (Global state)               │
│  • Pages: Login, Signup, Dashboard, Profile, Workout,      │
│    ExerciseSession, Nutrition, Wellness                    │
│  • Components: Navbar, Sidebar, Layout wrappers            │
│  • Services: api.js (17 API endpoints)                     │
└─────────────────────────────────────────────────────────────┘
                           ↕️ HTTP/JSON
┌─────────────────────────────────────────────────────────────┐
│                    ⚙️ BACKEND (Flask + PyMongo)              │
├─────────────────────────────────────────────────────────────┤
│  • app.py (17 REST endpoints)                               │
│  • /api/auth/* (signup, login, verify-otp, resend-otp)     │
│  • /api/profile (GET/POST user health profile)             │
│  • /api/recommend (ML workout classification)              │
│  • /api/plan (GET cached plan)                             │
│  • /api/stats/* (update, weekly, daily tracking)           │
│  • /api/wellness/* (chat, log, stats)                      │
│  • /api/nutrition/* (plan, foods)                          │
│  • MongoDB client (lazy connection)                        │
│  • ML model loading (joblib)                               │
│  • AI integration (Gemini + OpenAI SDKs)                   │
└─────────────────────────────────────────────────────────────┘
                           ↕️ MongoDB Atlas
┌─────────────────────────────────────────────────────────────┐
│                    🗄️ DATABASE (MongoDB Atlas)               │
├─────────────────────────────────────────────────────────────┤
│  • users (profile, stats, weeklyLog, streaks)              │
│  • workout_plans (schedule, exercises, completed days)     │
│  • nutrition_plans (totals, macros, daily_target)          │
│  • wellness_activities (mood, sleep, stress, timestamp)    │
│  • otp_verifications (email, otp, expires_at)              │
└─────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│                    🤖 ML / AI COMPONENTS                     │
├─────────────────────────────────────────────────────────────┤
│  • carewell_model.pkl (scikit-learn classifier)             │
│    → predicts: "Cardio Weight Loss", "Strength Building"   │
│  • nutrition_knn_model.pkl (NearestNeighbors k=5)          │
│    → finds similar foods by macros + calories              │
│  • nutrition_scaler.pkl (StandardScaler)                    │
│    → normalizes features for KNN                           │
│  • MediaPipe BlazePose (WASM, runs in browser)             │
│    → real-time pose detection, 33 landmarks               │
│  • Google Gemini 1.5 Flash (API)                           │
│    → context-aware wellness chatbot (primary)              │
│  • OpenAI GPT-3.5-Turbo (API)                              │
│    → plan generation + chatbot fallback                    │
└─────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│                    📱 CLIENT-SIDE PROCESSING                 │
├─────────────────────────────────────────────────────────────┤
│  • MediaPipe Pose detection (WASM)                          │
│    → 33 landmarks + visibility scores                      │
│  • Joint angle calculation (trigonometry)                   │
│  • Rep counter with phase transitions                       │
│  • Canvas rendering (mirror + skeleton overlay)            │
│  • No personal video data sent to server                    │
└─────────────────────────────────────────────────────────────┘
```

---

## 📚 Technology Stack

### Frontend
| Tech | Version | Purpose |
|------|---------|---------|
| **React** | 18.x | UI library, component-based architecture |
| **Vite** | 5.4 | Build tool, dev server, HMR |
| **React Router** | v6 | Client-side routing (Login, Dashboard, etc.) |
| **Material-UI (MUI)** | v5 | Component library, theming system |
| **MediaPipe** | 0.5 | Pose detection (BlazePose model) |
| **Recharts** | Latest | Data visualization (charts, graphs) |
| **Formik + Yup** | Latest | Form state management + validation |
| **Axios** | Latest | HTTP client for API calls |

### Backend
| Tech | Version | Purpose |
|------|---------|---------|
| **Flask** | 2.x | Web framework, REST API |
| **Flask-CORS** | Latest | Cross-origin request handling |
| **PyMongo** | Latest | MongoDB driver, async-ready |
| **scikit-learn** | 1.8.0 | ML model training & inference |
| **pandas** | Latest | Data manipulation, CSV handling |
| **NumPy** | Latest | Numerical computations |
| **joblib** | Latest | Model serialization (.pkl files) |
| **OpenAI** | Latest | GPT-3.5-Turbo API |
| **google-genai** | Latest | Gemini 1.5 Flash API |
| **python-dotenv** | Latest | Environment variable management |
| **dnspython** | Latest | MongoDB Atlas SRV lookup |
| **openpyxl** | Latest | Excel file handling |

### Database
| Tech | Purpose |
|------|---------|
| **MongoDB Atlas** | Cloud NoSQL database (cluster) |
| **PyMongo** | Python MongoDB driver |
| **TLS 1.2+** | Secure connection to Atlas |

### Deployment-Ready (Optional)
- **Docker** (for containerization)
- **Heroku/Railway** (backend hosting)
- **Vercel/Netlify** (frontend hosting)
- **MongoDB Atlas** (already cloud-hosted)

---

## ⚙️ Installation & Setup

### Prerequisites
- **Node.js** 16+ and **npm** 8+
- **Python** 3.11+
- **MongoDB Atlas** account (free tier available)
- **Git** for version control

### Step 1: Clone Repository
```bash
git clone https://github.com/yourusername/carewell-ai.git
cd carewell-ai
```

### Step 2: Backend Setup (Python)

#### 2a. Create Virtual Environment
```bash
python3.11 -m venv .venv
source .venv/bin/activate  # macOS/Linux
# OR
.venv\Scripts\activate  # Windows
```

#### 2b. Install Dependencies
```bash
cd backend
pip install -r requirements.txt
```

#### 2c. Environment Variables
Create `backend/.env`:
```env
# MongoDB
MONGODB_URI=mongodb+srv://username:password@cluster0.xyz.mongodb.net/carewell?retryWrites=true&w=majority

# OpenAI
OPENAI_API_KEY=sk-...

# Google Gemini
GOOGLE_API_KEY=AIzaSy...

# Email (for OTP)
EMAIL_USER=your-email@gmail.com
EMAIL_PASSWORD=your-app-password

# Flask
FLASK_ENV=development
```

#### 2d. Train/Load ML Models (if retraining)
```bash
cd ../model_training
python3.11 train_model.py  # Workout classifier
python3.11 train_nutrition_model.py  # Nutrition KNN
```

This generates `.pkl` files in `backend/models/`.

### Step 3: Frontend Setup (Node.js)

#### 3a. Install Dependencies
```bash
cd carewell-ai
npm install
```

#### 3b. Environment Variables
Create `carewell-ai/.env` (if needed):
```env
VITE_API_BASE_URL=http://localhost:5001
```

---

## 🚀 Running the Project

### Option 1: Run in Separate Terminals

#### Terminal 1: Backend
```bash
cd backend
source .venv/bin/activate
python3.11 app.py
# Output: Running on http://127.0.0.1:5001
```

#### Terminal 2: Frontend
```bash
cd carewell-ai
npm run dev
# Output: ➜ Local: http://localhost:5173/
```

### Option 2: Run with Background Jobs
```bash
# Backend
cd backend && source ../.venv/bin/activate && python3.11 app.py &

# Frontend
cd carewell-ai && npm run dev &
```

### Access the Application
- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:5001/api
- **Swagger Docs** (optional): http://localhost:5001/api/docs (if integrated)

---

## 📁 Project Structure

```
carewell-ai/
├── README.md (this file)
├── backend/
│   ├── app.py (Flask app, 1,459 lines, 17 endpoints)
│   ├── requirements.txt
│   ├── .env (environment variables)
│   ├── models/
│   │   ├── carewell_model.pkl (workout classifier)
│   │   ├── nutrition_knn_model.pkl (KNN food similarity)
│   │   ├── nutrition_scaler.pkl (feature normalizer)
│   │   └── nutrition_data.pkl (food dataset)
│   └── data/
│       ├── pakistani_indian_nutrition.csv (1,565 foods)
│       └── gym_recommendation.xlsx (exercise dataset)
├── carewell-ai/
│   ├── package.json
│   ├── vite.config.js
│   ├── .env (optional)
│   ├── index.html
│   ├── src/
│   │   ├── App.jsx (main router)
│   │   ├── main.jsx (entry point)
│   │   ├── index.css (global styles)
│   │   ├── components/
│   │   │   ├── Navbar.jsx
│   │   │   └── Sidebar.jsx
│   │   ├── context/
│   │   │   ├── AuthContext.jsx (user auth state)
│   │   │   └── ThemeContext.jsx (dark/light mode)
│   │   ├── layouts/
│   │   │   ├── MainLayout.jsx (authenticated pages)
│   │   │   └── AuthLayout.jsx (login/signup)
│   │   ├── pages/
│   │   │   ├── Login.jsx
│   │   │   ├── Signup.jsx
│   │   │   ├── Dashboard.jsx (stats + charts)
│   │   │   ├── Profile.jsx (BMI + health data)
│   │   │   ├── WorkoutPlan.jsx (plan generation)
│   │   │   ├── ExerciseSession.jsx (CV tracking)
│   │   │   ├── Nutrition.jsx (meal planning)
│   │   │   └── Wellness.jsx (mood/sleep + chatbot)
│   │   ├── services/
│   │   │   └── api.js (17 API functions)
│   │   └── assets/
│   │       └── exercises/ (GIFs for exercise demo)
│   └── public/
│       └── exercises/ (exercise reference images)
├── model_training/
│   ├── train_model.py (workout classifier)
│   ├── train_nutrition_model.py (KNN + calorie calculator)
│   ├── check_unique.py (data exploration)
│   └── inspect_data.py (dataset analysis)
├── FYP_Defence_Documentation.md (comprehensive project doc)
├── system_workflow_diagram.html (visual system flow)
└── architecture_*.puml (PlantUML diagrams for documentation)
```

---

## 🔌 API Endpoints

All endpoints return JSON. Base URL: `http://localhost:5001/api`

### Authentication
| Method | Endpoint | Purpose |
|--------|----------|---------|
| POST | `/auth/signup` | Register with email, generate OTP |
| POST | `/auth/verify-otp` | Verify OTP, create user |
| POST | `/auth/resend-otp` | Resend OTP if expired |
| POST | `/auth/login` | Login (if implemented) |

### Profile
| Method | Endpoint | Purpose |
|--------|----------|---------|
| GET | `/profile?userId={id}` | Fetch saved profile data |
| POST | `/profile` | Save/update profile (BMI, age, weight, etc.) |

### Workouts
| Method | Endpoint | Purpose |
|--------|----------|---------|
| POST | `/recommend` | Generate ML-based workout plan |
| GET | `/plan?userId={id}` | Fetch cached workout plan |
| POST | `/stats/update` | Log exercise session (calories, reps, duration) |
| GET | `/stats?userId={id}` | Fetch user stats (workouts, streak, calories) |
| GET | `/stats/weekly?userId={id}` | 7-day calorie breakdown |

### Nutrition
| Method | Endpoint | Purpose |
|--------|----------|---------|
| POST | `/nutrition/plan` | Generate meal plan (KNN + Mifflin-St Jeor) |
| GET | `/nutrition/foods?diet=veg&goal=weight_loss` | Get recommended foods |

### Wellness
| Method | Endpoint | Purpose |
|--------|----------|---------|
| POST | `/wellness/log` | Log mood, sleep, stress |
| GET | `/wellness/stats?userId={id}` | Get 7-day wellness trends |
| POST | `/wellness/chat` | Send message to AI chatbot |
| GET | `/wellness/history?userId={id}` | Fetch chat conversation history |

**Example Requests:**

```bash
# Signup
curl -X POST http://localhost:5001/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","password":"securepass","fitnessGoal":"weight_loss"}'

# Update Profile
curl -X POST http://localhost:5001/api/profile \
  -H "Content-Type: application/json" \
  -d '{"userId":"123","age":25,"weight":75,"height":180,"activityLevel":"moderate"}'

# Generate Workout Plan
curl -X POST http://localhost:5001/api/recommend \
  -H "Content-Type: application/json" \
  -d '{"userId":"123","age":25,"weight":75,"height":180,"bmi":23.1,"goal":"weight_loss"}'

# Log Exercise Session
curl -X POST http://localhost:5001/api/stats/update \
  -H "Content-Type: application/json" \
  -d '{"userId":"123","calories":250,"minutes":30,"reps":120,"sets":4}'

# Chat with AI
curl -X POST http://localhost:5001/api/wellness/chat \
  -H "Content-Type: application/json" \
  -d '{"userId":"123","message":"What is my BMI?","history":[]}'
```

---

## 🤖 ML Models & Algorithms

### 1. Workout Recommendation (scikit-learn Classifier)
**File**: `backend/models/carewell_model.pkl`

**Algorithm**: Random Forest / Gradient Boosting Classifier

**Input Features**:
- Age, Weight, Height, BMI
- Activity Level (sedentary, moderate, active, very active)
- Fitness Goal (weight loss, muscle gain, general fitness)
- Health Conditions (diabetes, hypertension, injuries)

**Output Classes**:
- "Cardio Weight Loss" → running, HIIT, jump rope
- "Strength Building" → weightlifting, compound movements
- "Flexibility" → yoga, stretching
- "Sports Training" → sport-specific routines

**Fallback**: If model fails, use hard-coded progressive plan

---

### 2. Nutrition Recommendation (KNN + Calorie Calculation)
**Files**: 
- `backend/models/nutrition_knn_model.pkl` (trained model)
- `backend/models/nutrition_scaler.pkl` (feature normalizer)
- `backend/models/nutrition_data.pkl` (food dataset)

**Algorithm**: k-Nearest Neighbors (k=5) with Euclidean distance

**Calorie Calculation** (Mifflin-St Jeor):
```
BMR = (10 × weight_kg) + (6.25 × height_cm) - (5 × age_years) + 5 (male) or -161 (female)
TDEE = BMR × Activity Multiplier
  - Sedentary: 1.2
  - Lightly active: 1.375
  - Moderately active: 1.55
  - Very active: 1.725
  - Extremely active: 1.9

Goal Adjustment:
  - Weight Loss: TDEE - 500 kcal
  - Muscle Gain: TDEE + 200 kcal
  - Bulk: TDEE + 400 kcal
```

**Features for KNN Matching**:
- Calories, Protein, Carbs, Fat, Fiber (normalized via StandardScaler)

**Dataset**:
- 1,565 Pakistani/Indian food items
- Examples: Biryani, Daal, Roti, Samosa, Nihari, Pulao, Kheer
- Macronutrient breakdown per 100g serving

**Meal Distribution** (daily):
- Breakfast: 25% of daily calories
- Lunch: 35%
- Snack: 10%
- Dinner: 30%

---

### 3. Real-Time Pose Detection (MediaPipe BlazePose)
**Library**: `@mediapipe/pose` (WASM module)

**Model**: BlazePose Lite (optimized for real-time)

**Output**: 33 body landmarks
```
Landmarks:
  0-10: Head (nose, eyes, ears)
  11-24: Torso & arms (shoulders, elbows, wrists)
  25-32: Legs (hips, knees, ankles)
```

**Processing**:
- Frame capture from webcam
- RGB normalization
- Pose detection inference (WASM, ~30 fps)
- Landmark extraction (x, y, z, visibility)

**Browser-Side Processing**: All landmarks computed locally, no video sent to server ✅

---

### 4. Joint Angle Calculation (Trigonometry)
**Formula**: Law of Cosines + Math.atan2

```javascript
function calculateAngle(pointA, pointB, pointC) {
  const radians = Math.atan2(
    pointC.y - pointB.y,
    pointC.x - pointB.x
  ) - Math.atan2(
    pointA.y - pointB.y,
    pointA.x - pointB.x
  );
  let angle = Math.abs(radians * 180.0 / Math.PI);
  if (angle > 180.0) angle = 360 - angle;
  return angle;
}
```

**Exercise-Specific Angles**:
- **Squat**: Knee angle (target: 80-110° at bottom)
- **Push-up**: Elbow angle (target: 70-100° at bottom)
- **Lunge**: Front knee angle (target: 90° at bottom)

---

### 5. AI Chatbot (Gemini + GPT Fallback)
**Primary**: Google Gemini 1.5 Flash
**Fallback**: OpenAI GPT-3.5-Turbo

**System Prompt Template**:
```
You are a friendly fitness and wellness coach assistant.
You have access to the user's personal health data:

👤 Profile:
- Name: {name}, Age: {age}, BMI: {bmi} ({bmi_category})
- Weight: {weight}kg, Height: {height}cm
- Activity Level: {activity_level}
- Known Conditions: {conditions}

💪 Fitness Stats (Last 7 Days):
- Total Workouts: {workout_count}
- Current Streak: {streak} days 🔥
- Total Calories: {total_calories}
- Active Minutes: {active_minutes}

📋 Current Workout Plan:
{full_plan_with_exercises}

😴 Wellness Trends (Last 7 Days):
- Avg Mood: {avg_mood}/10
- Avg Sleep: {avg_sleep} hours
- Stress Level: {avg_stress}/10

🥗 Nutrition:
- Daily Target: {daily_calories} kcal
- Macros: {protein}P / {carbs}C / {fat}F

Based on this data, provide personalized, encouraging, and actionable advice.
```

**Context Injection**:
- Full user profile
- Latest stats
- Complete 7-day workout plan
- Wellness history
- Nutrition targets
- Chat history (last 10 messages)

**Response Quality**:
- Uses user's real data to provide specific advice
- References completed exercises and current streak
- Considers mood/sleep for recommendations
- Suggests adjustments based on trends

---

## 📊 Database Schema

### MongoDB Collections

#### 1. `users`
```javascript
{
  _id: ObjectId,
  email: "user@example.com",
  password: "hashed_password", // ⚠️ Currently plain text (security issue)
  fitnessGoal: "weight_loss",
  emailVerified: true,
  createdAt: ISODate,
  
  // Profile
  profile: {
    age: 25,
    gender: "male",
    weight: 75, // kg
    height: 180, // cm
    activityLevel: "moderate",
    conditions: ["diabetes"],
    lastUpdated: ISODate
  },
  
  // Stats
  stats: {
    workouts: 15,
    totalCalories: 3750,
    totalMinutes: 450,
    streak: 5,
    lastWorkoutDate: ISODate
  },
  
  // Weekly Log
  weeklyLog: [
    { date: ISODate, calories: 250, minutes: 30, reps: 120, sets: 4 }
  ]
}
```

#### 2. `workout_plans`
```javascript
{
  _id: ObjectId,
  userId: ObjectId,
  plan: {
    category: "Cardio Weight Loss",
    days: [
      {
        day: 1,
        exercises: [
          { name: "Running", duration: 20, sets: 1, reps: "20 min" },
          { name: "Jump Rope", duration: 10, sets: 3, reps: 50 }
        ],
        completed: true,
        completedAt: ISODate
      }
    ],
    difficulty: "beginner",
    week: 1,
    createdAt: ISODate
  }
}
```

#### 3. `nutrition_plans`
```javascript
{
  _id: ObjectId,
  userId: ObjectId,
  plan: {
    dailyCalories: 2000,
    macros: { protein: 150, carbs: 200, fat: 67 },
    meals: [
      {
        meal: "breakfast",
        items: [
          { food: "Biryani", calories: 350, protein: 12, carbs: 45, fat: 8 }
        ],
        totalCalories: 350
      }
    ],
    createdAt: ISODate
  }
}
```

#### 4. `wellness_activities`
```javascript
{
  _id: ObjectId,
  userId: ObjectId,
  mood: 8, // 1-10
  sleep: 7.5, // hours
  sleepQuality: "good",
  stress: 4, // 1-10
  notes: "Felt great after workout!",
  loggedAt: ISODate
}
```

#### 5. `otp_verifications`
```javascript
{
  _id: ObjectId,
  email: "user@example.com",
  otp: "123456",
  expiresAt: ISODate, // 10 minutes from creation
  createdAt: ISODate
}
```

---

## 🎨 UI/UX Design

### Color Palette
- **Primary Teal**: #2A9D8F (buttons, accents)
- **Dark Blue**: #264653 (backgrounds)
- **Light Teal**: #A8D8D0 (text secondary)
- **Orange**: #F4A261 (alerts, warnings)
- **Success Green**: #27AE60 (positive feedback)
- **Dark Background**: #0F1117 (main bg)

### Typography
- **Headings**: Outfit Bold
- **Body Text**: Inter Regular / Medium
- **Monospace**: Fira Code (code blocks)

### Key Pages

#### 1. Login / Signup
- Centred form layout (AuthLayout)
- Email + password fields
- OTP verification modal
- Loading states

#### 2. Dashboard
- 4 stat cards (workouts, calories, minutes, streak)
- Recharts bar chart (7-day activity)
- Recent activity feed (60 entries)
- Responsive grid layout

#### 3. Profile
- Health metrics form (age, weight, height)
- Live BMI card (color-coded)
- Activity level dropdown
- Health conditions multi-select
- Save button with Snackbar feedback

#### 4. Workout Plan
- Card-based layout per day
- Exercise list with duration/reps
- Difficulty badges (Beginner/Intermediate/Advanced)
- Exercise GIF display
- "Start Session" button

#### 5. Exercise Session
- Full-screen camera canvas (mirrored)
- Rep counter overlay
- Joint angle display
- Form feedback text
- Session timer
- "End Session" button → stats save

#### 6. Nutrition
- Calorie target display
- Meal cards (Breakfast/Lunch/Snack/Dinner)
- Food items with macros (P/C/F)
- Meal distribution pie chart
- Dietary preference selector

#### 7. Wellness
- Mood/Sleep/Stress logging panel
- 7-day trend chart
- Chat interface (messages + AI responses)
- Conversation history
- Send button

### Responsive Design
- **Mobile**: Single-column layout, drawer navigation
- **Tablet**: 2-column layout, sidebar visible
- **Desktop**: Full 3-column + sidebar

---

## 🔑 Key Innovations

### 1. **Real-Time Exercise Form Correction (No Server Upload)**
✅ MediaPipe BlazePose runs 100% in the browser using WASM.
✅ Zero privacy concerns — no video data sent to server.
✅ ~30 fps real-time feedback.

### 2. **Multi-Model AI Fallback Strategy**
✅ Gemini 1.5 Flash (primary) → GPT-3.5-Turbo (fallback) ensures service continuity.
✅ If both fail, offline progressive plan builder kicks in.

### 3. **Context-Injected AI Chatbot**
✅ Full user data injected into system prompt for personalized responses.
✅ Conversations reference real workout/nutrition/wellness data.

### 4. **Pakistani/Indian Food Dataset**
✅ 1,565 culturally relevant foods (Biryani, Daal, Roti, etc.).
✅ Macro + calorie data for nutritional planning.

### 5. **Mifflin-St Jeor Metabolic Formula**
✅ Personalized calorie targets based on BMR × activity multiplier.
✅ Goal-specific adjustments (−500 loss, +400 bulk).

### 6. **Progressive Difficulty Scaling**
✅ Week 1: Beginner exercises
✅ Week 2: Intermediate progression
✅ Week 3+: Advanced challenges
✅ Rest days every 7 days

### 7. **Streak Gamification**
✅ Tracks consecutive workout days
✅ Day gap logic (same day: no change, previous: +1, gap >1: reset)
✅ Visual indicator (🔥 emoji)

---

## 🐛 Known Limitations

### Security Issues
1. **Passwords stored plain text** ⚠️
   - **Fix**: Use `bcrypt` or `argon2` hashing before saving
   - `pip install bcrypt`
   ```python
   hashed = bcrypt.hashpw(password.encode(), bcrypt.gensalt())
   ```

2. **No HTTPS/SSL in dev** (only localhost:5001)
   - **Fix**: Use self-signed certificates or deploy with HTTPS

3. **API keys exposed in .env files**
   - **Fix**: Use environment-specific `.env.example` + `.gitignore`

### Technical Debt
1. **scikit-learn version mismatch** 
   - Trained on 1.6.1, running on 1.8.0
   - **Fix**: Retrain model with current sklearn version:
   ```bash
   cd model_training && python3.11 train_model.py
   ```

2. **No input validation on frontend**
   - **Fix**: Add Formik/Yup validation to all forms

3. **MongoDB queries lack indexes**
   - **Fix**: Add indexes on `userId`, `email`, `expiresAt`

4. **No rate limiting on API**
   - **Fix**: Add Flask-Limiter to prevent DDoS

5. **Chat history not persisted**
   - **Fix**: Save to `wellness_activities` collection or new `chat_history` collection

### Feature Gaps
1. **No social features** (leaderboards, friend challenges)
2. **No email notifications** (only OTP via email)
3. **No offline mode** (app requires internet)
4. **No video export** (can't save exercise sessions)
5. **Limited exercise types** (9 exercises, can expand)

---

## 📝 License

This project is provided as-is for educational purposes (Final Year Project, BS Computer Science).

**For FYP Submission:**
- Include this README.md in your submission
- Update GitHub username in clone instructions
- Add your supervisor/institution name if required

---

## 🚀 Future Enhancements

### Short Term (1-2 months)
- [ ] Add bcrypt password hashing
- [ ] Implement JWT authentication tokens
- [ ] Add email notifications
- [ ] Create mobile app (React Native)
- [ ] Support more exercises (15+)

### Medium Term (3-6 months)
- [ ] Add social features (friend list, challenges)
- [ ] Implement video export for exercise sessions
- [ ] Add more AI models (custom pose correction)
- [ ] Support multiple languages
- [ ] Create admin dashboard

### Long Term (6-12 months)
- [ ] Offline-first mobile app
- [ ] Wearable integration (Apple Watch, Fitbit)
- [ ] Computer vision-based body composition analysis
- [ ] Voice-based coaching AI
- [ ] Integration with fitness trackers (Strava, MyFitnessPal)

---

## 🤝 Contributing

Contributions are welcome! To contribute:

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/your-feature`
3. Commit changes: `git commit -m "Add your feature"`
4. Push to branch: `git push origin feature/your-feature`
5. Open a Pull Request

---

## 📞 Support & Contact

**For project inquiries:**
- Email: your-email@example.com
- GitHub: [@yourusername](https://github.com/yourusername)

**For bug reports:**
- Create an issue in the GitHub repo with:
  - Steps to reproduce
  - Expected vs. actual behavior
  - Browser/OS details
  - Screenshots if applicable

---

## 📚 Additional Documentation

- **[FYP Defence Documentation](./FYP_Defence_Documentation.md)** — Comprehensive 12-section guide for committee presentation
- **[System Workflow Diagram](./system_workflow_diagram.html)** — Interactive SVG flowchart (open in browser)
- **[Architecture Diagrams](./architecture_*.puml)** — PlantUML diagrams for system design

---

**Last Updated**: April 28, 2026 | **Status**: Production-Ready for FYP Submission | **Version**: 1.0.0
