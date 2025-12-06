# Guide: Uploading Project to GitHub While Hiding Environment Files

This guide will help you safely upload your PlanMate project to GitHub while ensuring sensitive environment files are not exposed.

## ✅ Pre-Upload Checklist

### 1. Verify `.gitignore` is Set Up
Your project already has a comprehensive `.gitignore` file that excludes:
- All `.env` files (root and backend)
- `node_modules/`
- Upload directories
- Database files
- Other sensitive files

**Location:** `.gitignore` in the project root

### 2. Check for Existing `.env` Files
Before uploading, verify that no `.env` files are tracked by Git:

```bash
# Check if any .env files are currently tracked
git ls-files | grep -E "\.env$|\.env\."

# If any .env files appear, remove them from Git tracking (but keep local files)
git rm --cached backend/.env
git rm --cached .env
```

### 3. Create `.env.example` Template
A `.env.example` file has been created at `backend/.env.example` that shows:
- Required environment variables
- Example values (without sensitive data)
- Comments explaining each variable

**Important:** Never commit actual `.env` files. Only commit `.env.example`.

## 📤 Steps to Upload to GitHub

### Step 1: Initialize Git Repository (if not already done)

```bash
# Navigate to project root
cd /Users/lohanmadhineni/Documents/Project/planmate-ai-architect-main

# Initialize git (if not already initialized)
git init

# Check current status
git status
```

### Step 2: Verify `.gitignore` is Working

```bash
# Check what files Git would track
git status

# Verify .env files are NOT listed
# If .env files appear, they're already tracked - remove them:
git rm --cached backend/.env 2>/dev/null || true
git rm --cached .env 2>/dev/null || true
```

### Step 3: Stage Files for Commit

```bash
# Add all files (respecting .gitignore)
git add .

# Verify sensitive files are NOT staged
git status | grep -E "\.env$|\.env\."
# Should return nothing - if .env files appear, STOP and remove them first
```

### Step 4: Create Initial Commit

```bash
git commit -m "Initial commit: PlanMate AI Architect project

- Frontend: React + TypeScript + Vite
- Backend: Node.js + Express + PostgreSQL
- Features: AI-powered plan analysis, manual takeoff, material management
- Environment variables excluded via .gitignore"
```

### Step 5: Create GitHub Repository

1. Go to [GitHub.com](https://github.com) and sign in
2. Click the **+** icon → **New repository**
3. Name your repository (e.g., `planmate-ai-architect`)
4. **DO NOT** initialize with README, .gitignore, or license (you already have these)
5. Click **Create repository**

### Step 6: Connect Local Repository to GitHub

```bash
# Add GitHub remote (replace YOUR_USERNAME and REPO_NAME)
git remote add origin https://github.com/YOUR_USERNAME/REPO_NAME.git

# Or using SSH (if you have SSH keys set up):
# git remote add origin git@github.com:YOUR_USERNAME/REPO_NAME.git

# Verify remote was added
git remote -v
```

### Step 7: Push to GitHub

```bash
# Push to main branch
git branch -M main
git push -u origin main
```

## 🔒 Security Best Practices

### 1. Double-Check Before Pushing

Before pushing, always verify:

```bash
# List all files that will be pushed
git ls-files | grep -E "\.env$|password|secret|key"

# Should return nothing or only .env.example
```

### 2. If You Accidentally Committed `.env` Files

If you've already pushed `.env` files to GitHub:

```bash
# Remove from Git history (CAUTION: This rewrites history)
git filter-branch --force --index-filter \
  "git rm --cached --ignore-unmatch backend/.env .env" \
  --prune-empty --tag-name-filter cat -- --all

# Force push (WARNING: This will overwrite remote history)
git push origin --force --all

# Then immediately rotate all secrets that were exposed:
# - Database passwords
# - JWT secrets
# - API keys
```

**Better approach:** Use GitHub's secret scanning and rotate all exposed credentials immediately.

### 3. Use GitHub Secrets for CI/CD

If you set up GitHub Actions later, use GitHub Secrets:
1. Go to repository → **Settings** → **Secrets and variables** → **Actions**
2. Add secrets for: `DB_PASSWORD`, `JWT_SECRET`, `CLAUDE_API_KEY`, etc.
3. Reference them in workflows as `${{ secrets.DB_PASSWORD }}`

### 4. Add `.env` to `.gitignore` (Already Done)

Your `.gitignore` already includes:
```
.env
.env.local
.env.*.local
.env.production
.env.staging
backend/.env
backend/.env.local
backend/.env.production
```

## 📝 Environment Variables Reference

See `backend/.env.example` for the complete list of required environment variables:

- **Database:** `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`
- **Authentication:** `JWT_SECRET`, `JWT_EXPIRES_IN`
- **API Keys:** `CLAUDE_API_KEY` (or `ANTHROPIC_API_KEY`)
- **Server:** `PORT`, `NODE_ENV`, `FRONTEND_URL`
- **Optional:** Rate limiting, file upload settings

## 🚨 Important Reminders

1. ✅ **DO** commit `.env.example`
2. ❌ **DON'T** commit `.env` files
3. ✅ **DO** verify `.gitignore` before each commit
4. ❌ **DON'T** hardcode secrets in source code
5. ✅ **DO** rotate secrets if accidentally exposed

## 📚 Additional Resources

- [GitHub: Ignoring files](https://docs.github.com/en/get-started/getting-started-with-git/ignoring-files)
- [GitHub: Removing sensitive data](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository)
- [OWASP: Secrets Management](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html)

## ✅ Verification Commands

After uploading, verify your repository is secure:

```bash
# Clone to a temporary directory to verify
cd /tmp
git clone https://github.com/YOUR_USERNAME/REPO_NAME.git test-clone
cd test-clone

# Check that .env files are NOT present
ls -la backend/.env 2>&1
# Should show: "No such file or directory"

# Check that .env.example IS present
ls -la backend/.env.example
# Should show the file exists

# Clean up
cd ..
rm -rf test-clone
```

---

**Your project is now ready to be safely uploaded to GitHub!** 🎉

