#!/bin/bash

# CareWell AI - GitHub Repository Setup Script
# This script initializes your GitHub repository with proper structure

echo "🚀 CareWell AI - GitHub Setup Script"
echo "===================================="
echo ""

# Check if git is installed
if ! command -v git &> /dev/null; then
    echo "❌ Git is not installed. Please install Git first."
    echo "   macOS: brew install git"
    echo "   Linux: sudo apt-get install git"
    echo "   Windows: https://git-scm.com/download/win"
    exit 1
fi

echo "✅ Git is installed"

# Check if repository already initialized
if [ -d ".git" ]; then
    echo "✅ Git repository already exists"
else
    echo ""
    echo "📝 Initializing Git repository..."
    git init
    git config user.name "Your Name"
    git config user.email "your.email@example.com"
    echo "✅ Git repository initialized"
fi

echo ""
echo "📋 Files created:"
echo "  ✅ README.md - Main project documentation"
echo "  ✅ INSTALLATION.md - Detailed setup guide"
echo "  ✅ .gitignore - Excludes sensitive files"
echo "  ✅ .github/CONTRIBUTING.md - Contribution guidelines"

echo ""
echo "🔧 Next Steps:"
echo ""
echo "1. Create repository on GitHub:"
echo "   a. Go to https://github.com/new"
echo "   b. Name: carewell-ai"
echo "   c. Description: AI-Powered Fitness & Wellness Platform"
echo "   d. Make it Public or Private (your choice)"
echo "   e. Do NOT initialize with README/gitignore (we have them)"
echo "   f. Click 'Create repository'"
echo ""
echo "2. Add remote and push:"
echo "   git remote add origin https://github.com/YOUR_USERNAME/carewell-ai.git"
echo "   git branch -M main"
echo "   git add ."
echo "   git commit -m 'Initial commit: CareWell AI project'"
echo "   git push -u origin main"
echo ""
echo "3. Add GitHub settings:"
echo "   a. Go to Settings → Branches"
echo "   b. Set 'main' as default branch"
echo "   c. Enable branch protection (optional)"
echo ""
echo "4. Add topics (Settings → About):"
echo "   - fitness"
echo "   - wellness"
echo "   - ai"
echo "   - machine-learning"
echo "   - computer-vision"
echo "   - react"
echo "   - flask"
echo ""
echo "5. Enable GitHub Pages (optional):"
echo "   a. Settings → Pages"
echo "   b. Source: Deploy from a branch"
echo "   c. Branch: main /root"
echo ""

# Create GitHub Pages config (optional)
if [ ! -f "_config.yml" ]; then
    cat > _config.yml << 'EOF'
title: CareWell AI
description: AI-Powered Fitness & Wellness Platform
github_username: yourusername
theme: jekyll-theme-slate
EOF
    echo "✅ Created _config.yml for GitHub Pages"
fi

echo ""
echo "✨ Setup complete!"
echo ""
echo "📚 Documentation files:"
echo "  • README.md - Full project documentation"
echo "  • INSTALLATION.md - Step-by-step setup guide"
echo "  • .github/CONTRIBUTING.md - How to contribute"
echo "  • FYP_Defence_Documentation.md - Detailed module breakdown"
echo "  • system_workflow_diagram.html - Interactive system diagram"
echo ""
echo "🎯 Ready to push to GitHub!"
