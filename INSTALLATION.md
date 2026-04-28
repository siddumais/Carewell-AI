# 🚀 Detailed Installation Guide for CareWell AI

This guide provides comprehensive step-by-step instructions for setting up CareWell AI on your local machine.

## Table of Contents
1. [Prerequisites](#prerequisites)
2. [Cloning the Repository](#cloning-the-repository)
3. [Backend Setup (Python/Flask)](#backend-setup)
4. [Frontend Setup (Node/React)](#frontend-setup)
5. [Environment Configuration](#environment-configuration)
6. [Running the Application](#running-the-application)
7. [Troubleshooting](#troubleshooting)

---

## Prerequisites

### System Requirements
- **macOS/Linux/Windows** (with WSL2 for Windows)
- **At least 2GB RAM** available
- **500MB disk space** for dependencies

### Required Software

#### 1. Git
```bash
# macOS
brew install git

# Linux (Ubuntu/Debian)
sudo apt-get install git

# Windows
# Download from https://git-scm.com/download/win
```

**Verify installation:**
```bash
git --version  # Should show v2.x+
```

#### 2. Node.js & npm
```bash
# macOS
brew install node

# Linux (Ubuntu/Debian)
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# Windows
# Download from https://nodejs.org/ (LTS version recommended)
```

**Verify installation:**
```bash
node --version  # Should show v16+ (tested on v18)
npm --version   # Should show v8+
```

#### 3. Python 3.11+
```bash
# macOS
brew install python@3.11

# Linux (Ubuntu/Debian)
sudo apt-get install python3.11 python3.11-dev python3.11-venv

# Windows
# Download from https://www.python.org/downloads/
# ⚠️ Check "Add Python to PATH" during installation
```

**Verify installation:**
```bash
python3.11 --version  # Should show Python 3.11.x
```

#### 4. MongoDB Atlas Account (Cloud Database)
1. Go to https://www.mongodb.com/cloud/atlas
2. Sign up for free account
3. Create a cluster (M0 free tier)
4. Get connection string: `mongodb+srv://username:password@cluster.xyz.mongodb.net/carewell?retryWrites=true&w=majority`

---

## Cloning the Repository

### Step 1: Open Terminal/Command Prompt

**macOS/Linux:**
```bash
open -a Terminal
```

**Windows (PowerShell):**
```powershell
Start-Process powershell
```

### Step 2: Navigate to Your Workspace
```bash
cd ~/Documents/projects  # Or your preferred location
# OR
cd /Users/yourusername/Downloads  # If using Downloads
```

### Step 3: Clone the Repository
```bash
git clone https://github.com/yourusername/carewell-ai.git
cd carewell-ai
```

**Verify cloning:**
```bash
ls -la  # Should show: backend/, carewell-ai/, model_training/, README.md, etc.
```

---

## Backend Setup

### Step 1: Navigate to Backend Directory
```bash
cd backend
```

### Step 2: Create Virtual Environment
```bash
# Create venv
python3.11 -m venv .venv

# Activate venv
source .venv/bin/activate  # macOS/Linux

# If using Windows (PowerShell)
.\.venv\Scripts\activate.ps1

# If using Windows (Command Prompt)
.venv\Scripts\activate.bat
```

**Verify activation:** Your terminal should show `(.venv)` prefix.

### Step 3: Upgrade pip
```bash
pip install --upgrade pip setuptools wheel
```

### Step 4: Install Dependencies
```bash
pip install -r requirements.txt
```

**Expected output:**
```
Successfully installed flask, pandas, scikit-learn, pymongo, openai, google-genai, ...
```

### Step 5: Create Environment File
Create `backend/.env` file:

```bash
# Using nano editor
nano .env

# OR using VS Code
code .env

# OR create manually and copy-paste contents
```

**Add the following content:**

```env
# ============================================
# MONGODB ATLAS CONNECTION
# ============================================
MONGODB_URI=mongodb+srv://username:password@cluster0.abc123.mongodb.net/carewell?retryWrites=true&w=majority

# ============================================
# OPENAI API
# ============================================
# Get key from: https://platform.openai.com/api-keys
OPENAI_API_KEY=sk-...your-actual-key...

# ============================================
# GOOGLE GEMINI API
# ============================================
# Get key from: https://ai.google.dev/
GOOGLE_API_KEY=AIzaSy...your-actual-key...

# ============================================
# EMAIL CONFIGURATION (for OTP)
# ============================================
# Gmail: https://myaccount.google.com/apppasswords
# Create app-specific password for SMTP
EMAIL_USER=your-email@gmail.com
EMAIL_PASSWORD=xxxx xxxx xxxx xxxx  # 16-char app password (spaces included)

# ============================================
# FLASK CONFIGURATION
# ============================================
FLASK_ENV=development
FLASK_DEBUG=True
SECRET_KEY=your-secret-key-here-min-32-chars
```

### Step 6: Verify Installation
```bash
python -c "import flask, pandas, pymongo; print('✅ All imports successful!')"
```

### Step 7: Test Backend
```bash
python3.11 app.py
```

**Expected output:**
```
✅ MongoDB client created (lazy connection)
✅ Nutrition model loaded: 1565 food items
Dataset loaded and lookup map successfully!
 * Running on http://127.0.0.1:5001
Press CTRL+C to quit
```

**Test endpoint** (in another terminal):
```bash
curl http://localhost:5001/api/health  # If endpoint exists
# OR just visit http://localhost:5001 in browser (may show 404, that's OK)
```

---

## Frontend Setup

### Step 1: Navigate to Frontend Directory
```bash
cd ../carewell-ai
```

### Step 2: Install Dependencies
```bash
npm install
```

**Expected output:**
```
added 200+ packages in 45s
```

### Step 3: Create Environment File (Optional)
Create `carewell-ai/.env`:

```env
VITE_API_BASE_URL=http://localhost:5001
```

### Step 4: Verify Installation
```bash
npm --version  # Verify npm is working
```

### Step 5: Build Check
```bash
npm run build  # Creates dist/ folder
```

**Expected output:**
```
✓ built in 2.45s
```

---

## Environment Configuration

### MongoDB Atlas Setup (Detailed)

1. **Create Account**
   - Visit https://account.mongodb.com/account/register
   - Sign up with email/Google

2. **Create Cluster**
   - Click "Create Cluster"
   - Select "M0 (Free)" tier
   - Choose region closest to you
   - Click "Create Cluster" (takes 3-5 minutes)

3. **Set Network Access**
   - Go to "Security" → "Network Access"
   - Click "Add IP Address"
   - Select "Allow access from anywhere" (0.0.0.0/0)
   - Click "Confirm"

4. **Create Database User**
   - Go to "Security" → "Database Access"
   - Click "Add New Database User"
   - Set username: `radys` (or your choice)
   - Set password: `1212cluster` (or secure password)
   - Click "Add User"

5. **Get Connection String**
   - Go to "Databases" → "Connect"
   - Click "Connect your application"
   - Select "Node.js"
   - Copy connection string
   - Replace `<password>` with your password
   ```
   mongodb+srv://radys:1212cluster@cluster0.dbgw1qp.mongodb.net/carewell?retryWrites=true&w=majority
   ```
   - Paste into `.env` file

### OpenAI Setup

1. **Create Account**
   - Visit https://platform.openai.com/signup
   - Sign up with email

2. **Get API Key**
   - Go to https://platform.openai.com/api-keys
   - Click "Create new secret key"
   - Copy key: `sk-...`
   - Add to `.env`: `OPENAI_API_KEY=sk-...`

3. **Set Usage Limits** (Optional but recommended)
   - Go to "Billing" → "Usage limits"
   - Set hard limit to $5/month
   - Set soft limit to $2/month

### Google Gemini Setup

1. **Get API Key**
   - Visit https://ai.google.dev/
   - Click "Get API Key"
   - Create new API key (select project)
   - Copy key: `AIzaSy...`
   - Add to `.env`: `GOOGLE_API_KEY=AIzaSy...`

### Gmail Setup (for OTP emails)

1. **Enable 2-Factor Authentication**
   - Go to https://myaccount.google.com/security
   - Click "2-Step Verification"
   - Complete setup

2. **Create App Password**
   - Go to https://myaccount.google.com/apppasswords
   - Select "Mail" → "Windows Computer" (or your OS)
   - Click "Generate"
   - Copy 16-character password: `xxxx xxxx xxxx xxxx`
   - Add to `.env`:
   ```env
   EMAIL_USER=your-email@gmail.com
   EMAIL_PASSWORD=xxxx xxxx xxxx xxxx
   ```

---

## Running the Application

### Option 1: Separate Terminals (Recommended for Development)

**Terminal 1 - Backend:**
```bash
cd /path/to/carewell-ai/backend
source .venv/bin/activate
python3.11 app.py
```

**Terminal 2 - Frontend:**
```bash
cd /path/to/carewell-ai/carewell-ai
npm run dev
```

**Access:**
- Frontend: http://localhost:5173
- Backend API: http://localhost:5001/api
- Open frontend in browser automatically

### Option 2: Single Terminal with Background Jobs

```bash
# From project root
cd backend && source ../.venv/bin/activate && python3.11 app.py &
sleep 2  # Wait for backend to start
cd ../carewell-ai && npm run dev
```

### Option 3: Using Process Manager (Production-like)

**Install PM2** (optional):
```bash
npm install -g pm2
```

**Create `ecosystem.config.js`:**
```javascript
module.exports = {
  apps: [
    {
      name: 'carewell-backend',
      script: './backend/app.py',
      interpreter: 'python3.11',
      env: { FLASK_ENV: 'development' }
    },
    {
      name: 'carewell-frontend',
      script: './carewell-ai/node_modules/.bin/vite',
      cwd: './carewell-ai'
    }
  ]
};
```

**Run:**
```bash
pm2 start ecosystem.config.js
pm2 logs
```

---

## Troubleshooting

### Backend Issues

#### Problem: "Python 3.11 not found"
```bash
# Try alternate paths
python3 --version
python --version
python3.11 -m venv .venv
```

#### Problem: "ModuleNotFoundError: No module named 'flask'"
```bash
# Reinstall dependencies
pip install --upgrade pip
pip install -r requirements.txt --force-reinstall
```

#### Problem: "MongoDB connection timeout"
```bash
# Check connection string
# Verify IP whitelist: https://cloud.mongodb.com/v2/...#security/network/accessList
# Test connection in Python:
python -c "from pymongo import MongoClient; print('Connected!' if MongoClient('YOUR_URI').server_info() else 'Failed')"
```

#### Problem: "InconsistentVersionWarning" (scikit-learn)
```bash
# This is just a warning, but to fix:
cd model_training
python3.11 train_model.py  # Retrains with current sklearn version
```

#### Problem: "OpenAI API key invalid"
```bash
# Verify key format and permissions
# Check quotas: https://platform.openai.com/account/billing/overview
# Test key:
python -c "import openai; openai.api_key='sk-...'; print(openai.Model.list())"
```

### Frontend Issues

#### Problem: "npm: command not found"
```bash
# Install Node.js from https://nodejs.org/
which node  # Verify installation
```

#### Problem: "Port 5173 already in use"
```bash
# Kill process on port 5173
lsof -i :5173
kill -9 <PID>

# OR use different port
npm run dev -- --port 3000
```

#### Problem: "Cannot find module '@mediapipe/pose'"
```bash
# Reinstall dependencies
rm -rf node_modules package-lock.json
npm install
npm run dev
```

#### Problem: "CORS error when calling backend"
```bash
# Ensure backend is running on port 5001
# Check .env: VITE_API_BASE_URL=http://localhost:5001
# Verify Flask-CORS is installed: pip list | grep cors
```

### General Issues

#### Problem: "Git clone fails"
```bash
# Check internet connection
ping github.com

# Try HTTPS if SSH fails
git clone https://github.com/yourusername/carewell-ai.git

# Update git
git --version  # Should be 2.x+
```

#### Problem: "Cannot activate virtual environment"
```bash
# On macOS/Linux
source .venv/bin/activate

# On Windows PowerShell (run as Administrator)
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
.\.venv\Scripts\activate.ps1

# On Windows Command Prompt
.venv\Scripts\activate.bat
```

#### Problem: ".env file not loading"
```bash
# Backend .env location: backend/.env
# Verify with:
python -c "import os; print(os.getenv('MONGODB_URI'))"

# Frontend .env location: carewell-ai/.env
# Verify with: npm run dev (check console output)
```

---

## Verifying Complete Setup

### Checklist
- [ ] Git installed and repository cloned
- [ ] Node.js & npm installed
- [ ] Python 3.11+ installed
- [ ] Virtual environment created and activated
- [ ] Backend dependencies installed (`pip list` shows flask, pandas, etc.)
- [ ] Frontend dependencies installed (`npm list | head -20` shows react, vite, etc.)
- [ ] MongoDB Atlas connected (test connection)
- [ ] OpenAI API key working
- [ ] Google Gemini API key working
- [ ] Gmail app password configured
- [ ] Backend runs on http://127.0.0.1:5001
- [ ] Frontend runs on http://localhost:5173
- [ ] Can access login page without errors
- [ ] Can create account and receive OTP email

### Quick Test
```bash
# Terminal 1
cd backend && source ../.venv/bin/activate && python3.11 app.py

# Terminal 2
cd carewell-ai && npm run dev

# Browser
open http://localhost:5173
# Should see login page without console errors
```

---

## Next Steps

1. **Review Documentation**
   - Read `README.md` for project overview
   - Check `FYP_Defence_Documentation.md` for detailed module info

2. **Explore Code**
   - Check `backend/app.py` for API endpoints
   - Review `carewell-ai/src/pages` for UI components
   - Study `model_training/` for ML models

3. **Start Development**
   - Create a feature branch: `git checkout -b feature/your-feature`
   - Make changes and test
   - Commit: `git commit -m "feat: add your feature"`
   - Push: `git push origin feature/your-feature`

4. **Deploy** (Optional)
   - Backend: Heroku, Railway, AWS, Google Cloud
   - Frontend: Vercel, Netlify, GitHub Pages
   - Database: Already using MongoDB Atlas ✅

---

## Support

**Still having issues?**

1. Check this troubleshooting section again
2. Review `README.md` → Known Limitations
3. Search GitHub issues: https://github.com/yourusername/carewell-ai/issues
4. Create new issue with:
   - Error message (full text)
   - Steps to reproduce
   - Your environment (OS, Python version, Node version)
   - Screenshot if applicable

---

**Happy coding! 🚀**

Last updated: April 28, 2026
