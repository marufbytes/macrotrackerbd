# MacroTracker BD

A responsive web application built to calculate health metrics and track daily calories, macros, and water intake for Bangladeshi meals.

Live Site: https://meal-calorie-calculator-lime.vercel.app/  
GitHub: https://github.com/marufbytes/meal_calorie_calculator

---

## Overview

Most calorie tracking apps focus on Western foods. Logging everyday Bangladeshi meals like bhaat, daal, bhorta, ruti, and macher jhol is often difficult and inaccurate.

MacroTracker BD solves this problem. It offers a simple web platform where users can calculate daily calorie targets, log authentic local dishes, and track hydration in one place.

I built this project out of a hobby and a practical daily need. The focus was on creating a fast, easy tool made for local food habits in Bangladesh. It runs directly in the browser without requiring user accounts or a paid backend.

---

## What It Does

- **Bangladeshi Food Database:** Includes preloaded calories, protein, carbs, and fats for local rice dishes, breads, daal, fish, meat, bhorta, vaji, street snacks, sweets, and packaged brands.
- **Health Metrics Calculator:** Calculates BMI with health status, BMR using the Mifflin-St Jeor formula, and TDEE across five activity levels.
- **Flexible Unit Inputs:** Switch between centimeters or feet and inches for height, and kilograms or pounds for weight.
- **Daily Calorie & Macro Goals:** Adjusts daily calorie and macro targets based on fitness goals like fat loss, maintenance, or muscle gain.
- **Daily Meal Logging:** Organize food under Breakfast, Lunch, Dinner, and Snacks with quick portion controls.
- **Open Food Facts Live Search:** Search packaged snacks by product name or barcode number to fetch live nutrition values.
- **Water Intake Tracker:** Sets a daily water target based on body weight and logs intake with quick buttons.
- **Interactive Charts:** Displays daily calorie progress and macro splits using visual charts.
- **Auto-Save Storage:** Saves your profile, meals, and water logs in browser LocalStorage automatically.
- **Dark and Light Interface:** Built-in theme toggle with clean icons across mobile, tablet, and desktop screens.

---

## Tech Stack

- **Framework:** React (Vite)
- **Language:** TypeScript
- **UI & Styling:** Tailwind CSS, Lucide Icons
- **Charts:** Recharts
- **External API:** Open Food Facts API
- **Storage:** Browser LocalStorage
- **Hosting:** Vercel

---

## Project Structure

```text
meal_calorie_calculator/
├── public/                          # Static favicon and SVG icons
├── src/
│   ├── assets/                      # Static images and logos
│   ├── components/                  # UI components
│   │   ├── FoodSearchModal.tsx      # Local database and live barcode search
│   │   ├── Header.tsx               # Navigation header and theme toggle
│   │   ├── MacroCharts.tsx          # Recharts calorie and macro visuals
│   │   ├── MealSection.tsx          # Breakfast, lunch, dinner, and snack logs
│   │   ├── MetricsCard.tsx          # BMI, BMR, TDEE, and water goal display
│   │   ├── ProfileForm.tsx          # Age, gender, activity, and goal inputs
│   │   ├── UnitInputs.tsx           # cm/ft-in and kg/lbs unit toggles
│   │   └── WaterTracker.tsx         # Daily water intake tracker
│   ├── data/
│   │   └── foods/                   # Categorized Bangladeshi food datasets
│   │       ├── bhortaAndVaji.ts
│   │       ├── breadsAndRotis.ts
│   │       ├── daalAndCurries.ts
│   │       ├── drinksAndFruits.ts
│   │       ├── fishItems.ts
│   │       ├── helper.ts
│   │       ├── index.ts             # Combines all food datasets
│   │       ├── meatAndPoultry.ts
│   │       ├── packagedAndBranded.ts
│   │       ├── riceAndGrains.ts
│   │       ├── streetAndFastFood.ts
│   │       └── sweetsPithasAndBakery.ts
│   ├── hooks/
│   │   └── useLocalStorage.ts       # Persistent browser storage hook
│   ├── services/
│   │   └── openFoodFacts.ts         # Open Food Facts API service
│   ├── types/
│   │   └── index.ts                 # TypeScript interfaces
│   ├── utils/                       # Calculation helpers
│   │   ├── conversions.ts           # Height and weight unit conversions
│   │   ├── health.ts                # BMI, BMR, TDEE, and water formulas
│   │   └── nutrition.ts             # Macro and calorie totals
│   ├── App.tsx                      # Main application layout
│   ├── index.css                    # Tailwind CSS setup
│   └── main.tsx                     # Application entry point
├── eslint.config.js                 # ESLint configuration
├── index.html                       # Root HTML file
├── package.json                     # Dependencies and scripts
├── postcss.config.js                # PostCSS configuration
├── tailwind.config.js               # Tailwind CSS configuration
├── tsconfig.json                    # TypeScript configuration
└── vite.config.ts                   # Vite configuration
```

---

## Local Setup

### Requirements

- Node.js (v18 or higher)
- npm or pnpm

### 1. Clone the repository

```bash
git clone [https://github.com/marufbytes/meal_calorie_calculator.git](https://github.com/marufbytes/meal_calorie_calculator.git)
cd meal_calorie_calculator
```

### 2. Install dependencies

```bash
npm install
```

### 3. Run the dev server

```bash
npm run dev
```

Open http://localhost:5173 in your browser. No environment variables or database setup are needed.

---

## Deployment Notes

This project is deployed on Vercel as a client-side React and Vite app. All user logs stay in the browser using `localStorage`. Live product lookups call the public Open Food Facts API directly without an API key.

To deploy your own copy:
1. Push your repository to GitHub.
2. Import the project on Vercel.
3. Keep the default Vite settings (`npm run build` and `dist` output folder).
4. Hit Deploy.

---

## Author

**Maruf Ahammed**  
Department of Computer Science and Engineering  
American International University-Bangladesh (AIUB)  
Email: marufahammed496@gmail.com  
Portfolio: https://marufahammed.me/index.html  
GitHub: https://github.com/marufbytes
