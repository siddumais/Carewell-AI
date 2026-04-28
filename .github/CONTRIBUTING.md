# Contributing to CareWell AI

Thank you for your interest in contributing to CareWell AI! This document provides guidelines and instructions for contributing to the project.

## Code of Conduct

- Be respectful and inclusive
- Provide constructive feedback
- Report issues professionally
- Help others succeed

## Getting Started

### 1. Fork & Clone
```bash
git clone https://github.com/yourusername/carewell-ai.git
cd carewell-ai
```

### 2. Create Feature Branch
```bash
git checkout -b feature/your-feature-name
```

### 3. Set Up Development Environment
```bash
# Backend
cd backend
python3.11 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt

# Frontend
cd ../carewell-ai
npm install
```

### 4. Make Changes
- Write clean, readable code
- Follow project conventions
- Add comments for complex logic
- Test your changes

### 5. Commit & Push
```bash
git add .
git commit -m "feat: add new feature" # follow conventional commits
git push origin feature/your-feature-name
```

### 6. Create Pull Request
- Provide clear description
- Reference any related issues (#123)
- Request review from maintainers

## Coding Standards

### Python (Backend)
- **Style**: PEP 8
- **Line length**: 88 chars (Black formatter)
- **Type hints**: Recommended for functions
- **Docstrings**: Required for functions/classes

```python
def calculate_bmi(weight: float, height: float) -> float:
    """
    Calculate BMI from weight and height.
    
    Args:
        weight: Weight in kg
        height: Height in cm
    
    Returns:
        BMI value
    """
    return weight / (height / 100) ** 2
```

### JavaScript/React (Frontend)
- **Style**: ESLint + Prettier
- **Line length**: 80 chars
- **Components**: Functional components with hooks
- **Props**: PropTypes or TypeScript

```javascript
import React, { useState } from 'react';

export const BMICard = ({ bmi, weight, height }) => {
  const [unit, setUnit] = useState('metric');
  
  return (
    <div className="bmi-card">
      <h2>Your BMI: {bmi.toFixed(1)}</h2>
    </div>
  );
};
```

## Pull Request Process

1. **Update docs** if adding new features
2. **Add tests** (if applicable)
3. **Ensure no conflicts** with main branch
4. **Request reviews** from 1-2 maintainers
5. **Address feedback** promptly
6. **Squash commits** before merge if requested

## Commit Message Convention

Use [Conventional Commits](https://www.conventionalcommits.org/):

```
feat: add nutrition KNN recommendation
fix: resolve camera mirror flip issue
docs: update README with API endpoints
style: format code with Black
test: add exercise angle calculation tests
chore: update dependencies
```

## Testing

### Backend
```bash
cd backend
python -m pytest tests/
```

### Frontend
```bash
cd carewell-ai
npm test
```

## Reporting Issues

### Bug Reports
Include:
- **Title**: Clear, concise description
- **Environment**: Python/Node version, OS, browser
- **Steps to reproduce**: Exact reproduction steps
- **Expected behavior**: What should happen
- **Actual behavior**: What actually happened
- **Screenshots**: If applicable

### Feature Requests
Include:
- **Use case**: Why this feature is needed
- **Proposed solution**: How it should work
- **Alternative approaches**: Other ideas
- **Priority**: Low/Medium/High

## Feature Development Checklist

- [ ] Feature branch created
- [ ] Code written with comments
- [ ] Tests added/updated
- [ ] Documentation updated
- [ ] No breaking changes
- [ ] Commits are clean and descriptive
- [ ] PR description is complete
- [ ] All checks pass (lint, tests)
- [ ] Code review approved

## Areas for Contribution

### High Priority
- [ ] Implement bcrypt password hashing
- [ ] Add input validation (Formik/Yup)
- [ ] Add rate limiting (Flask-Limiter)
- [ ] Create unit tests for ML models
- [ ] Add MongoDB indexes

### Medium Priority
- [ ] Expand exercise library (15+ exercises)
- [ ] Add email notifications
- [ ] Create admin dashboard
- [ ] Implement JWT tokens
- [ ] Add caching layer (Redis)

### Low Priority
- [ ] UI/UX improvements
- [ ] Add more color themes
- [ ] Performance optimizations
- [ ] Documentation improvements
- [ ] Code refactoring

## Review Expectations

**Timeline**: Reviews typically completed within 2-3 days

**Feedback**: Maintainers may request:
- Code style changes
- Additional tests
- Documentation updates
- Performance improvements

**Approval**: At least 1 maintainer approval required before merge

## Questions?

- Open a GitHub Discussion
- Check existing issues
- Review documentation
- Contact maintainers

---

**Thank you for contributing to CareWell AI! 🎉**
