# Lify — Mobile Fitness Application

Author: Theo Carvalho Oliver  
Project: Cross-platform mobile app for personalized workouts

---

## Overview
Lify is a cross-platform fitness app that helps users plan, track, and follow personalized workout routines. It uses secure authentication, real-time data sync, and third‑party APIs to deliver an interactive training experience.

---

## Features
- Firebase authentication (email/password)
- Personalized workout routines and sessions
- Diet and nutrition search and logging
- Running route utilities (Google APIs)
- Real-time sync (Firebase) and cloud-backed storage
- Modern React Native UI (Expo) with TypeScript

---

## Tech Stack
- Frontend: React Native (Expo), TypeScript
- Backend: Node.js, Express, Firebase Admin
- APIs: Google (Maps/Geocoding), Spoonacular (nutrition)
- Tooling: Git, VS Code, Gitleaks

---

## Monorepo Structure
- lify-frontend/ — React Native app (Expo), TypeScript
  - components/, screens/, styles/, assets/
  - android/, ios/ native projects
  - firebaseConfig.ts (web config — public by design)
- lify-backend/ — Express API + Firebase Admin
  - routes/
    - diet/ (Spoonacular integration)
    - running/ (Google APIs utilities)
    - workout/, admin/
  - config/firebase.js
  - .env.example (environment variable template)