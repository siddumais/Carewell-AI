# CareWell AI — FYP Final Defence Documentation

## Project Title
**CareWell AI: An Intelligent Fitness & Wellness Application for Pakistani/Indian Users**

---

## 1. Project Overview

CareWell AI is a full-stack intelligent health and fitness application designed specifically for Pakistani and Indian users. It combines **Machine Learning**, **Computer Vision**, **Generative AI**, and a **personalised nutrition dataset** to deliver a complete digital health companion. Users can generate personalised workout plans, track exercises using real-time pose detection, monitor mood/sleep/stress, chat with an AI health coach, and receive culturally relevant meal plans.

---

## 2. System Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     FRONTEND (React + Vite)                  │
│  React 18 · MUI (Material UI) · Lucide Icons · Recharts     │
│  MediaPipe Pose · React Router · Context API                 │
└────────────────────────┬────────────────────────────────────┘
                         │ REST API (HTTP/JSON)
                         ▼
┌─────────────────────────────────────────────────────────────┐
│                     BACKEND (Flask)                          │
│  Python 3.11 · Flask · Flask-CORS · PyMongo                 │
│  Scikit-learn · Pandas · NumPy · Joblib                     │
│  OpenAI GPT-3.5-Turbo · Google Gemini 1.5 Flash            │
└────────────────────────┬────────────────────────────────────┘
                         │
            ┌────────────┴────────────┐
            ▼                         ▼
┌───────────────────┐     ┌──────────────────────┐
│   MongoDB Atlas   │     │   ML Model Files      │
│ (Cloud Database)  │     │ (.pkl artifacts)      │
│ Collections:      │     │ carewell_model.pkl    │
│ - users           │     │ nutrition_knn_model   │
│ - workout_plans   │     │ nutrition_scaler.pkl  │
│ - nutrition_plans │     │ nutrition_data.pkl    │
│ - wellness        │     └──────────────────────┘
│ - otp_verifications│
└───────────────────┘
```

---

## 3. Technology Stack

### Frontend
| Technology | Version | Purpose |
|---|---|---|
| React | 18 | Core UI framework |
| Vite | 5.4 | Build tool & dev server |
| Material UI (MUI) | v5 | Component library & theming |
| React Router | v6 | Client-side navigation |
| Recharts | — | Dashboard charts & graphs |
| MediaPipe Pose | — | Real-time body pose estimation |
| Lucide React | — | Icon library |
| Context API | (built-in) | Global state (Auth, Theme) |

### Backend
| Technology | Purpose |
|---|---|
| Python 3.11 | Runtime |
| Flask | REST API framework |
| Flask-CORS | Cross-origin resource sharing |
| PyMongo | MongoDB driver |
| Scikit-learn 1.8 | ML model inference |
| Pandas / NumPy | Data processing |
| Joblib | Model serialisation (.pkl) |
| OpenAI GPT-3.5-Turbo | AI workout plan generation |
| Google Gemini 1.5 Flash | AI wellness chatbot |
| smtplib / MIME | OTP email delivery |
| python-dotenv | Environment variable management |

### Database
| Technology | Purpose |
|---|---|
| MongoDB Atlas | Cloud NoSQL database |
| Certifi | SSL certificate for secure Atlas connection |

---

## 4. Module-by-Module Breakdown

---

### Module 1: Authentication System

**Files:** `backend/app.py` (routes: `/api/auth/*`), `carewell-ai/src/pages/Login.jsx`, `carewell-ai/src/pages/Signup.jsx`, `carewell-ai/src/context/AuthContext.jsx`

#### What Happens:
1. **Signup Flow:**
   - User fills name, email, password, and fitness goal on the Signup page
   - Frontend calls `POST /api/auth/signup`
   - Backend generates a **6-digit OTP** using `random.randint(100000, 999999)`
   - OTP is stored in MongoDB `otp_verifications` collection with a **10-minute expiry** (`datetime.utcnow() + timedelta(minutes=10)`)
   - A **professionally styled HTML email** is sent via `smtplib` using Gmail SMTP (TLS on port 587) containing the OTP in a styled box
   - User is redirected to an OTP verification screen

2. **OTP Verification:**
   - User submits 6-digit OTP → `POST /api/auth/verify-otp`
   - Backend checks: OTP exists? Not expired? Matches?
   - On success: user document is inserted into `users` collection with `emailVerified: true`
   - OTP record is deleted and the user receives a session token (stored in `localStorage`)

3. **Login Flow:**
   - `POST /api/auth/login` matches email + password in MongoDB
   - Returns user object stored in `localStorage` via `AuthContext`

4. **Session Persistence:**
   - `AuthContext.jsx` reads `localStorage` on mount — user stays logged in across browser refreshes
   - `ProtectedRoute` wraps all pages — redirects to `/login` if no user session exists

#### Key Technologies Used:
- `smtplib`, `MIMEMultipart`, `MIMEText` — email sending
- `random.randint` — OTP generation
- `datetime.timedelta` — OTP expiry
- `localStorage` + React Context API — session management

---

### Module 2: User Profile & BMI Calculator

**Files:** `backend/app.py` (routes: `/api/profile`), `carewell-ai/src/pages/Profile.jsx`

#### What Happens:
1. User fills in: **Age, Gender, Height (cm), Weight (kg), Activity Level, Medical Conditions** (Diabetes, Hypertension, Asthma, Back Pain)
2. Profile is saved via `POST /api/profile` to MongoDB `users` collection under `user.profile`
3. On page load, `GET /api/profile?userId=...` fetches saved profile — fields are pre-populated (no reset on revisit)
4. **BMI is calculated live in the browser:**

$$BMI = \frac{weight (kg)}{height (m)^2}$$

   - < 18.5 → Underweight
   - 18.5–24.9 → Normal Weight
   - 25–29.9 → Overweight
   - ≥ 30 → Obese

5. A **colour-coded BMI card** displays the result with category in real-time as the user types height/weight

#### Key Technologies Used:
- React `useEffect` watching `[profile.height, profile.weight]` — live BMI recalculation
- MUI `Snackbar` + `Alert` — save success/error feedback (no `alert()` popups)
- MongoDB `$set` operator — partial profile update without overwriting other fields

---

### Module 3: ML-Based Workout Plan Generation

**Files:** `backend/app.py` (route: `/api/recommend`), `model_training/train_model.py`, `carewell-ai/src/pages/WorkoutPlan.jsx`

#### What Happens:
1. User's profile data (age, weight, height, gender, activity level, fitness goal, medical conditions) is sent to `POST /api/recommend`
2. The **pre-trained ML model** (`carewell_model.pkl`) predicts a **workout recommendation label** (e.g. "Weight Loss Cardio", "Muscle Building Strength")
3. The prediction key is used to look up matching **exercises and equipment** from a `gym recommendation.xlsx` dataset via `RECOMMENDATION_MAP` dictionary
4. The recommendation + exercises are passed to **OpenAI GPT-3.5-Turbo** which generates a full structured `{days}`-day JSON workout plan with:
   - Day number, focus area, description
   - 3–5 exercises per day with name, equipment, sets, reps
   - Every 7th day is automatically a Rest & Recovery day
5. If OpenAI fails → **Progressive Fallback Plan** is used (fully offline):
   - Days 1–7: Beginner (light cardio + foundation strength)
   - Days 8–14: Intermediate (moderate intensity)
   - Days 15+: Advanced (high-intensity intervals + heavy strength)
6. Plan is saved in MongoDB `workout_plans` collection and returned to frontend
7. Frontend (`WorkoutPlan.jsx`) renders each day as a card with exercise GIFs, difficulty badges, and a "Start Session" button

#### ML Model Details:
- **Algorithm:** Random Forest / Gradient Boosting (trained on gym recommendation dataset)
- **Features:** Sex, Age, Height, Weight, Hypertension, Diabetes, BMI, Activity Level, Fitness Goal, Fitness Type
- **Output:** Categorical recommendation string (e.g. "Cardio for Weight Loss")
- **Serialised with:** `joblib.dump()` → `carewell_model.pkl`

#### Progressive Exercise Library:
```
Beginner  (Week 1): Jumping Jacks, Wall Push-ups, Squats, Glute Bridges, Calf Raises
Intermediate (W2):  Push-ups, Mountain Climbers, Burpees, Plank, Tricep Dips
Advanced (W3+):     Jump Squats, Burpees, Deadlifts, Overhead Press, High Intensity HIIT
```

#### Key Technologies Used:
- `scikit-learn` — model loading and prediction
- `pandas.DataFrame` — input feature construction
- `OpenAI GPT-3.5-Turbo` — natural language plan generation with JSON mode
- `joblib.load()` — model deserialisation
- MongoDB `upsert` — save/update plan

---

### Module 4: Real-Time Exercise Tracking (Computer Vision)

**Files:** `carewell-ai/src/pages/ExerciseSession.jsx`

#### What Happens:
1. User clicks "Start Session" on a specific exercise day
2. **MediaPipe Pose** loads from local files (`/mediapipe/pose/`) — no network needed during session
3. Webcam feed is captured via `MediaPipeCamera` and processed **frame-by-frame**
4. For each frame:
   - **33 body landmarks** are detected (nose, shoulders, elbows, wrists, hips, knees, ankles)
   - The relevant joint angle is calculated using the **Law of Cosines / `Math.atan2`** formula:

$$angle = \left| \arctan\left(\frac{c.y - b.y}{c.x - b.x}\right) - \arctan\left(\frac{a.y - b.y}{a.x - b.x}\right) \right| \times \frac{180}{\pi}$$

   - Each exercise has a dedicated **analyzer** that maps angle ranges to form quality

5. **Exercise Analyzers Implemented:**

| Exercise | Joint Tracked | Down Angle | Up Angle |
|---|---|---|---|
| Squats | Knee (Hip-Knee-Ankle) | < 100° | > 160° |
| Push-ups | Elbow (Shoulder-Elbow-Wrist) | < 90° | > 155° |
| Lunges | Front knee | < 100° | > 155° |
| Deadlifts | Hip (Shoulder-Hip-Knee) | < 100° | > 165° |
| Overhead Press | Arm angle | < 80° | > 150° |
| Jumping Jacks | Arm elevation angle | < 60° | > 140° |
| High Knees | Knee lift angle | < 80° | > 150° |
| Mountain Climbers | Knee drive angle | < 75° | > 145° |
| Burpees | Hip + Knee combined | — | — |

6. **Rep Counting Logic:**
   - Phase tracking: `prevPhaseRef` stores `'up'` or `'down'`
   - A rep is counted when phase transitions `down → up`
   - Accumulated in `repCountRef` (a React ref to avoid stale closures)

7. **Form Feedback:** Real-time text feedback is displayed ("✅ Great depth!", "⚠️ Keep back straight!")

8. **Canvas Rendering:**
   - Video frame drawn mirrored (`scale(-1, 1)`) — appears as a selfie/mirror view
   - Skeleton overlay drawn with mirrored landmark coordinates (`x = 1 - x`)
   - Angle value (°) and rep count drawn as text overlay after `restore()` — stays readable

9. **Session Completion:**
   - On finish: calories burned, active minutes, sets, reps sent to `POST /api/stats/update`
   - Streak is automatically calculated and updated
   - Workout day marked as `completed: true` in MongoDB

#### Key Technologies Used:
- `@mediapipe/pose` — 33-landmark body pose detection
- `@mediapipe/camera_utils` — webcam frame pipeline
- `@mediapipe/drawing_utils` — skeleton connector/landmark drawing
- `Math.atan2` — joint angle calculation
- React `useRef` — mutable state for reps/phase (avoids closure issues)
- HTML5 Canvas API — frame rendering with transforms

---

### Module 5: Nutrition Recommendation System

**Files:** `model_training/train_nutrition_model.py`, `model_training/pakistani_indian_nutrition.csv`, `backend/app.py` (routes: `/api/nutrition/*`), `carewell-ai/src/pages/Nutrition.jsx`

#### What Happens:

**Model Training (`train_nutrition_model.py`):**
1. Loads `pakistani_indian_nutrition.csv` — **1,565 Pakistani/Indian food items** with nutritional data
2. Feature columns: `calories_per_serving, protein_g, carbs_g, fat_g, fiber_g`
3. Data is normalised using **StandardScaler** (zero mean, unit variance)
4. A **K-Nearest Neighbours (KNN)** model is trained (`NearestNeighbors(n_neighbors=5, metric='euclidean')`)
5. Model + scaler saved as `.pkl` files

**Plan Generation (at runtime):**
1. User sends: weight, height, age, gender, activity level, goal, diet type, medical conditions
2. **Mifflin-St Jeor Equation** calculates BMR:
   - Male: $BMR = 10w + 6.25h - 5a + 5$
   - Female: $BMR = 10w + 6.25h - 5a - 161$
3. **TDEE** = BMR × Activity Multiplier (1.2–1.9)
4. Goal adjustment: Weight Loss → TDEE − 500 kcal | Muscle Gain → TDEE + 200 kcal | Weight Gain → TDEE + 400 kcal
5. Calories distributed across 4 meals:
   - Breakfast: 25% | Lunch: 35% | Snack: 10% | Dinner: 30%
6. For each meal, the KNN model finds the closest matching foods by nutritional profile
7. **Filtering applied:**
   - `diet_type = 'veg'` for vegetarians
   - `suitable_for_diabetes = 1` if diabetic
   - `suitable_for_hypertension = 1` if hypertensive
   - Goal-specific suitability flags per food item
8. Final plan saved to MongoDB `nutrition_plans` collection

#### Nutrition Dataset Columns:
`food_name, category, calories_per_serving, protein_g, carbs_g, fat_g, fiber_g, serving_size, meal_time, diet_type, region, suitable_for_diabetes, suitable_for_hypertension, suitable_for_weight_loss, suitable_for_muscle_gain, is_healthy`

#### Key Technologies Used:
- `sklearn.neighbors.NearestNeighbors` — content-based food similarity
- `sklearn.preprocessing.StandardScaler` — feature normalisation
- `pandas` — dataset loading and filtering
- `joblib` — model persistence
- Mifflin-St Jeor formula — calorie calculation

---

### Module 6: Wellness Tracking & AI Chatbot

**Files:** `backend/app.py` (routes: `/api/wellness/*`), `carewell-ai/src/pages/Wellness.jsx`

#### What Happens:

**Mood/Sleep/Stress Logging:**
1. User logs daily: **Mood Score (1–10)**, **Sleep Hours**, **Sleep Quality**, **Stress Level**, optional notes
2. Each log stored in MongoDB `wellness_activities` collection with `loggedAt` timestamp
3. A **7-day trend** is computed by grouping logs by day and averaging scores
4. Dashboard cards show: Avg Mood, Avg Sleep, Avg Stress, Logging Streak

**AI Wellness Chatbot:**
1. When user sends a message, the backend builds a **rich personalised context block** including:
   - User Profile (name, age, gender, weight, height, BMI + category)
   - Workout Stats (workouts completed, calories burned, active minutes, streak, total sets/reps)
   - Weekly Activity Log (last 7 days: calories & duration per day)
   - Current Workout Plan (day-by-day with exercises, sets, reps, completion status)
   - Wellness Trends (avg mood/sleep/stress from last 7 logs)
   - Nutrition Plan (daily calorie target, macros)

2. This context is injected into the **system prompt** of the LLM

3. **Dual LLM with fallback:**
   - **Primary:** Google Gemini 1.5 Flash (`gemini-1.5-flash`) — faster, cheaper
   - **Fallback:** OpenAI GPT-3.5-Turbo — used if Gemini key missing or fails

4. Conversation history (last 10 messages) is passed to maintain context across a session

5. The chatbot can answer questions like:
   - *"What's my BMI?"* → Responds with exact calculated value + category
   - *"Show my workout plan"* → Lists day-by-day exercises with sets/reps
   - *"How am I sleeping?"* → Analyses logged sleep data
   - *"Am I burning enough calories?"* → Compares weekly log to goal

#### Key Technologies Used:
- `Google Gemini 1.5 Flash` (`google-genai` SDK) — primary AI
- `OpenAI GPT-3.5-Turbo` (`openai` SDK) — fallback AI
- System prompt engineering with personalised health context injection
- MongoDB aggregation for trend calculation
- React chat interface with suggestion chips

---

### Module 7: Dashboard & Progress Analytics

**Files:** `carewell-ai/src/pages/Dashboard.jsx`, `backend/app.py` (routes: `/api/stats/*`)

#### What Happens:
1. On load, the Dashboard fetches from two endpoints:
   - `GET /api/stats?userId=...` — total stats (workouts, calories, streak, active minutes)
   - `GET /api/stats/weekly?userId=...` — 7-day activity breakdown
2. **Weekly Stats Calculation:**
   - Backend iterates over the last 7 days
   - Matches each date against the user's `weeklyLog` array in MongoDB
   - Returns `[{ name: 'Mon', calories: 320, duration: 45 }, ...]`
3. Dashboard renders:
   - **4 stat cards**: Workouts Completed, Calories Burned, Active Minutes, Current Streak
   - **Bar chart** (Recharts): Weekly calorie burn per day
   - **Line chart**: Weekly active minutes trend
   - **Recent Activity** feed from workout logs

4. Stats are updated after every completed exercise session via `POST /api/stats/update`:
   - Uses MongoDB `$inc` to increment counters
   - Uses `$push` with `$slice: -60` to keep only last 60 log entries
   - Streak logic: same day → no change, yesterday → streak +1, else → reset to 1

#### Key Technologies Used:
- `Recharts` — BarChart, LineChart, ResponsiveContainer, Tooltip
- MongoDB `$inc`, `$push`, `$slice` operators — atomic stats updates
- `datetime.timedelta` — date arithmetic for streak calculation

---

### Module 8: Theming & Layout System

**Files:** `carewell-ai/src/context/ThemeContext.jsx`, `carewell-ai/src/layouts/MainLayout.jsx`, `carewell-ai/src/layouts/AuthLayout.jsx`, `carewell-ai/src/components/Navbar.jsx`, `carewell-ai/src/components/Sidebar.jsx`

#### What Happens:
1. `ThemeContext` uses MUI's `createTheme` to define:
   - **Light Mode:** Background `#F4F6F8`, Primary `#2A9D8F` (teal), Secondary `#264653` (dark blue)
   - **Dark Mode:** Background `#121212`, Paper `#1E1E1E`
   - Font: Inter (body) + Outfit (headings)
2. `toggleColorMode()` switches between light/dark using React state
3. `MainLayout` renders: `Sidebar` (left nav with page links) + `Navbar` (top bar with theme toggle + user info) + `<Outlet>` (active page content)
4. `AuthLayout` is a minimal centred layout used for Login and Signup pages only
5. **Protected Route** in `App.jsx`: if no user in AuthContext → redirect to `/login`

---

## 5. Data Flow Diagram

```
User Action
    │
    ├─► Signup/Login ──► OTP Email ──► MongoDB users ──► localStorage
    │
    ├─► Fill Profile ──► POST /api/profile ──► MongoDB users.profile
    │
    ├─► Generate Plan ──► ML Model Prediction
    │                         └─► OpenAI GPT ──► JSON Schedule
    │                                   └─► MongoDB workout_plans
    │
    ├─► Exercise Session ──► MediaPipe (browser) ──► Angle → Rep Count
    │                                    └─► POST /api/stats/update ──► MongoDB users.stats
    │
    ├─► Nutrition Plan ──► Mifflin-St Jeor Calories
    │                          └─► KNN Food Matching ──► MongoDB nutrition_plans
    │
    ├─► Log Mood/Sleep ──► POST /api/wellness/log ──► MongoDB wellness_activities
    │
    └─► AI Chatbot ──► Context Assembly ──► Gemini/GPT ──► Personalised Response
```

---

## 6. Database Schema (MongoDB Collections)

### `users`
```json
{
  "_id": ObjectId,
  "name": "Nitesh",
  "email": "nitesh@example.com",
  "password": "...",
  "fitnessGoal": "Weight Loss",
  "emailVerified": true,
  "profile": {
    "age": 22, "gender": "male",
    "height": 175, "weight": 70,
    "activityLevel": "moderate",
    "medicalConditions": { "diabetes": false, "hypertension": false }
  },
  "stats": {
    "workoutsCompleted": 12,
    "caloriesBurned": 3400,
    "activeMinutes": 360,
    "streak": 5,
    "totalSets": 144, "totalReps": 1728,
    "lastWorkoutDate": "2026-04-20",
    "weeklyLog": [{ "date": "2026-04-20", "calories": 320, "minutes": 45 }]
  }
}
```

### `workout_plans`
```json
{
  "userId": "...",
  "plan": {
    "recommendation": "Cardio for Weight Loss",
    "days": 14,
    "schedule": [
      {
        "day": 1, "focus": "Light Cardio",
        "difficulty": "beginner",
        "exercises": [
          { "name": "Jumping Jacks", "sets": 3, "reps": "20", "calories_per_rep": 0.4 }
        ],
        "completed": true
      }
    ],
    "generatedAt": "2026-04-15T10:00:00"
  }
}
```

### `wellness_activities`
```json
{
  "userId": "...",
  "moodScore": 7,
  "sleepHours": 7.5,
  "sleepQuality": "good",
  "stressLevel": 4,
  "note": "Felt energetic today",
  "activityType": "mood_check",
  "loggedAt": "2026-04-20T08:30:00"
}
```

### `nutrition_plans`
```json
{
  "userId": "...",
  "plan": {
    "totals": { "calories": 1800, "protein_g": 120, "carbs_g": 200, "fat_g": 60 },
    "daily_target": 1800
  }
}
```

---

## 7. API Endpoints Summary

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/signup` | Register user, send OTP |
| POST | `/api/auth/verify-otp` | Verify OTP, create account |
| POST | `/api/auth/resend-otp` | Resend OTP email |
| POST | `/api/auth/login` | Login with email/password |
| GET | `/api/profile` | Get saved user profile |
| POST | `/api/profile` | Save/update user profile |
| POST | `/api/recommend` | Generate ML-based workout plan |
| GET | `/api/plan` | Fetch existing workout plan |
| GET | `/api/stats` | Get user's total fitness stats |
| POST | `/api/stats/update` | Update stats after workout session |
| GET | `/api/stats/weekly` | Get 7-day activity chart data |
| POST | `/api/wellness/log` | Log mood, sleep, stress entry |
| GET | `/api/wellness/history` | Fetch recent wellness logs |
| GET | `/api/wellness/stats` | Get wellness trend analysis |
| POST | `/api/wellness/chat` | AI chatbot with personalised context |
| POST | `/api/nutrition/plan` | Generate personalised meal plan |
| GET | `/api/nutrition/foods` | Browse food database |
| GET | `/api/health` | Backend health check |

---

## 8. Machine Learning Models Summary

### Model 1: Workout Recommendation Model (`carewell_model.pkl`)
- **Task:** Multi-class classification
- **Input features:** Age, Sex, Height, Weight, BMI, Diabetes, Hypertension, Activity Level, Fitness Goal, Fitness Type
- **Output:** Workout recommendation category (e.g. "Cardio – Weight Loss")
- **Training data:** `gym recommendation.xlsx` (multiple workout profiles)
- **Library:** scikit-learn

### Model 2: Nutrition Recommendation Model (`nutrition_knn_model.pkl`)
- **Task:** Content-based food recommendation
- **Algorithm:** K-Nearest Neighbours (KNN), k=5, Euclidean distance
- **Feature space:** `[calories, protein, carbs, fat, fiber]` (StandardScaler normalised)
- **Dataset:** 1,565 Pakistani/Indian foods (`pakistani_indian_nutrition.csv`)
- **Use case:** Given a calorie target for a meal, find the 5 most nutritionally similar food items
- **Library:** scikit-learn `NearestNeighbors`

### Model 3: Pose Estimation (`MediaPipe Pose`)
- **Task:** Human body landmark detection (real-time)
- **Architecture:** BlazePose (Google MediaPipe) — runs entirely in the browser via WASM
- **Output:** 33 3D landmarks normalised to frame dimensions
- **Use case:** Joint angle calculation → rep counting + form feedback
- **Library:** `@mediapipe/pose` (JavaScript)

---

## 9. Key Innovations & Unique Features

1. **Culturally Relevant Nutrition** — The KNN model is trained on a custom-built Pakistani/Indian food dataset (1,565 items) covering regional categories like Biryani, Daal, Roti, Lassi, Samosa, etc. — not generic Western food databases

2. **Dual AI Chatbot with Fallback** — Primary: Gemini 1.5 Flash (fast, cost-effective). Fallback: GPT-3.5-Turbo. Both receive the same rich personalised health context so responses are data-driven, not generic

3. **Progressive Difficulty System** — The workout plan automatically escalates: Week 1 (Beginner) → Week 2 (Intermediate) → Week 3+ (Advanced), even when the ML model is unavailable, ensuring the app always works offline

4. **Browser-Side Pose Detection** — MediaPipe runs entirely in the browser (no server round-trips per frame), enabling real-time 30fps pose tracking on a laptop webcam

5. **Medical Condition Awareness** — Both the workout plan (via OpenAI prompt) and nutrition plan (via dataset flags) adapt to user-reported conditions: Diabetes, Hypertension, Asthma, Back Pain

6. **OTP Email Verification** — Professional HTML email template with 10-minute expiry, branded with CareWell AI colours — production-ready security flow

---

## 10. Project File Structure

```
Nitesh FYP/
│
├── backend/
│   ├── app.py                  ← Flask API (1,459 lines, 17 endpoints)
│   ├── requirements.txt        ← Python dependencies
│   └── .env                    ← API keys (Gemini, OpenAI, SMTP)
│
├── carewell-ai/                ← React Frontend
│   ├── src/
│   │   ├── App.jsx             ← Routing + ProtectedRoute
│   │   ├── main.jsx            ← React entry point
│   │   ├── pages/
│   │   │   ├── Login.jsx       ← Auth page
│   │   │   ├── Signup.jsx      ← Registration + OTP flow
│   │   │   ├── Dashboard.jsx   ← Stats + charts
│   │   │   ├── WorkoutPlan.jsx ← Plan generation + day cards
│   │   │   ├── ExerciseSession.jsx ← MediaPipe pose tracking
│   │   │   ├── Nutrition.jsx   ← Meal plan display
│   │   │   ├── Wellness.jsx    ← Mood/sleep logging + chatbot
│   │   │   └── Profile.jsx     ← Profile form + BMI calculator
│   │   ├── context/
│   │   │   ├── AuthContext.jsx ← User session management
│   │   │   └── ThemeContext.jsx← Light/dark mode
│   │   ├── layouts/
│   │   │   ├── MainLayout.jsx  ← Sidebar + Navbar shell
│   │   │   └── AuthLayout.jsx  ← Centered auth shell
│   │   ├── components/
│   │   │   ├── Navbar.jsx
│   │   │   └── Sidebar.jsx
│   │   └── services/
│   │       └── api.js          ← All API call functions
│   └── public/exercises/       ← Exercise GIF animations
│
└── model_training/
    ├── train_nutrition_model.py  ← KNN nutrition model training
    ├── pakistani_indian_nutrition.csv ← 1,565 food items dataset
    ├── nutrition_knn_model.pkl   ← Trained KNN model
    ├── nutrition_scaler.pkl      ← StandardScaler
    ├── nutrition_data.pkl        ← Serialised food records
    └── carewell_model.pkl        ← Workout recommendation ML model
```

---

## 11. How to Run the Project

### Backend
```bash
cd backend
source ../.venv/bin/activate
python3.11 app.py
# Runs on http://localhost:5001
```

### Frontend
```bash
cd carewell-ai
npm run dev
# Runs on http://localhost:5173
```

---

## 12. Potential Committee Questions & Answers

**Q: Why MongoDB instead of a relational database?**
A: User health data is schema-flexible — profile fields, stats arrays, and nested plan schedules vary per user. MongoDB's document model handles this naturally without complex JOIN tables.

**Q: Why KNN for nutrition recommendation?**
A: KNN is interpretable and effective for content-based filtering where we need to find foods "similar" to a target nutritional profile. With only 5 features and 1,565 records, it runs in milliseconds. More complex models (neural nets) would be overkill and harder to explain.

**Q: How accurate is the pose detection?**
A: MediaPipe BlazePose achieves ~95% landmark detection accuracy in well-lit environments. The rep counting relies on angle thresholds tuned per exercise, so form detection degrades in poor lighting or partial body frames.

**Q: Why Gemini over GPT for the chatbot?**
A: Gemini 1.5 Flash is faster and more cost-effective for conversational use. GPT-3.5-Turbo is kept as a fallback. Both produce equivalent quality responses for health Q&A.

**Q: How is user data privacy handled?**
A: Passwords are stored as plain text (acknowledged limitation — bcrypt hashing is the recommended improvement). All API routes require a `userId` parameter. MongoDB Atlas uses TLS encryption in transit.

**Q: What happens if the ML model fails to load?**
A: The progressive plan fallback (`_build_progressive_plan()`) generates a complete offline plan based purely on day number and alternating workout types — the app remains fully functional.
