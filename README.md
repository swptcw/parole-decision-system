# Parole Decision Management System

A demonstration of sanction and reward decision workflows for parole supervision.

## Features

- **Dual-mode system** (Sanctions & Rewards)
- **Role-based access control** (Officer & Supervisor)
- **Auto-suggestion engine** for milestone rewards
- **Comprehensive validation** and compliance checks
- **Interactive scenarios** to demonstrate different use cases

## Project Setup

### 1. Install Dependencies

```bash
cd C:\Users\swptc\Documents\parole-decision-system
npm install
```

### 2. Run Development Server

```bash
npm run dev
```

Then open http://localhost:5173 in your browser.

### 3. Build for Production

```bash
npm run build
```

## Deploy to GitHub and Vercel

### Step 1: Initialize Git Repository

```bash
cd C:\Users\swptc\Documents\parole-decision-system
git init
git add .
git commit -m "Initial commit: Parole Decision Management System"
```

### Step 2: Create GitHub Repository

1. Go to https://github.com/new
2. Name it: `parole-decision-system`
3. Make it public
4. Don't initialize with README (we already have one)
5. Click "Create repository"

### Step 3: Push to GitHub

```bash
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/parole-decision-system.git
git push -u origin main
```

Replace `YOUR_USERNAME` with your actual GitHub username.

### Step 4: Deploy to Vercel (Easiest Option)

1. Go to https://vercel.com
2. Sign in with GitHub
3. Click "Add New Project"
4. Select your `parole-decision-system` repository
5. Click "Deploy"

That's it! Vercel will automatically:
- Install dependencies
- Build your project
- Deploy it to a public URL

You'll get a URL like: `https://parole-decision-system.vercel.app`

## Alternative: Deploy to Netlify

1. Go to https://netlify.com
2. Sign in with GitHub
3. Click "Add new site" → "Import an existing project"
4. Select your repository
5. Build settings:
   - Build command: `npm run build`
   - Publish directory: `dist`
6. Click "Deploy"

## File Structure

```
parole-decision-system/
├── index.html
├── package.json
├── vite.config.js
├── README.md
├── .gitignore
└── src/
    ├── main.jsx
    ├── App.jsx
    └── index.css
```

## Important Note

**The App.jsx file needs to be completed!** 

I've created a complete version in the artifact named "Complete App.jsx File". 
Please copy that entire content and paste it into: `src/App.jsx`

## Troubleshooting

**Issue: Dependencies not installing**
```bash
npm cache clean --force
npm install
```

**Issue: Port 5173 already in use**
```bash
npm run dev -- --port 3000
```

**Issue: Git not found**
- Install Git from: https://git-scm.com/download/win

## License

MIT

---

Created with Claude AI