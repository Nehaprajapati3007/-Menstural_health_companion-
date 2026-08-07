# 🌸 HerWellness

> A privacy-focused menstrual cycle and daily wellness tracking dashboard built with Next.js and Firebase.

HerWellness helps users record menstrual cycle details and daily wellness habits in one place. The app stores personal logs securely for authenticated users and turns cycle and wellness data into simple, interactive insights.

## ✨ Features

### Cycle tracking

- Record period start and end dates
- Track flow intensity: Light, Medium, Heavy, and Very Heavy
- Record pain level and symptoms
- Add personal notes about discomfort, mood, or unusual changes
- View saved cycle history
- Delete individual cycle logs

### Wellness tracking

- Track mood and energy level
- Record sleep hours, water intake, stress, and exercise
- Add daily wellness notes
- Calculate a wellness score out of 100
- View saved wellness logs
- Delete individual wellness entries

### Insights dashboard

- Wellness score summary
- Seven-entry wellness trend chart
- Insight severity distribution
- Mood-based filtering
- Sleep, stress, hydration, and exercise averages
- Recent activity timeline
- Cycle and wellness pattern insights
- Spotlight view for important insights

### User experience

- Firebase Authentication protected routes
- Responsive design for mobile, tablet, and desktop
- Loading skeletons and empty states
- Form validation and error messages
- Interactive symptom chips and mood filters
- Accessible buttons, labels, and chart descriptions

## 🛠️ Tech Stack

- **Framework:** Next.js with App Router
- **Language:** TypeScript
- **UI:** React
- **Styling:** Tailwind CSS
- **Icons:** Lucide React
- **Authentication:** Firebase Authentication
- **Database:** Cloud Firestore
- **Deployment:** Vercel-compatible

## 📁 Project Structure

```text
src/
├── app/
│   ├── insights/
│   │   └── page.tsx
│   ├── log-cycle/
│   │   └── page.tsx
│   └── log-wellness/
│       └── page.tsx
├── components/
│   └── ProtectedRoute.tsx
├── lib/
│   ├── firebase.ts
│   └── health.ts
└── types/
    └── health.ts
```

## 🔄 How the app works

1. A user signs in through Firebase Authentication.
2. Protected routes verify the current authenticated user.
3. Cycle and wellness data is stored under that user's Firestore document path.
4. The app loads recent logs and converts them into typed UI data.
5. Health utility functions calculate dashboard statistics and generate insights.
6. Users can review trends, filter insights, and delete old entries.

## 🗃️ Firestore Data Structure

```text
users/{userId}/cycleLogs/{logId}
users/{userId}/wellnessLogs/{logId}
```

### Cycle log document

```text
{
  startDate: string,
  endDate: string,
  flow: string,
  painLevel: string,
  symptoms: string[],
  notes: string,
  createdAt: timestamp
}
```

### Wellness log document

```text
{
  date: string,
  mood: string,
  sleepHours: number,
  waterGlasses: number,
  stressLevel: number,
  exerciseMinutes: number,
  energyLevel: string,
  notes: string,
  wellnessScore: number,
  createdAt: timestamp
}
```

## 🚀 Getting Started

### Prerequisites

- Node.js 18 or newer
- npm, pnpm, yarn, or bun
- A Firebase project
- Git

### 1. Clone the repository

```bash
git clone https://github.com/your-username/herwellness.git
cd herwellness
```

Replace the repository URL with your actual GitHub repository URL.

### 2. Install dependencies

```bash
npm install
```

### 3. Configure Firebase

Enable the following services in your Firebase project:

- Authentication
- Cloud Firestore

Create a `.env.local` file in the project root:

```env
NEXT_PUBLIC_FIREBASE_API_KEY=your_api_key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_storage_bucket
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
NEXT_PUBLIC_FIREBASE_APP_ID=your_app_id
```

Use the exact variable names expected by your `src/lib/firebase.ts` file.

> Never commit `.env.local` or expose private server credentials in a public repository.

### 4. Start the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## 🔐 Firestore Security Rules

```js
rules_version = '2';

service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId}/{document=**} {
      allow read, write: if request.auth != null
        && request.auth.uid == userId;
    }
  }
}
```

Before production use, review and test these rules carefully in the Firebase console.

## 📜 Available Scripts

```bash
npm run dev       # Start the development server
npm run build     # Create a production build
npm run start     # Start the production server
npm run lint      # Run ESLint checks
```

## ✅ Production Checklist

- [ ] Firebase Authentication is enabled
- [ ] Firestore database is created
- [ ] Firestore security rules are configured
- [ ] All Firebase environment variables are added
- [ ] `.env.local` is included in `.gitignore`
- [ ] `npm run lint` passes
- [ ] `npm run build` passes
- [ ] Production environment variables are configured in Vercel
- [ ] Login, cycle logging, wellness logging, insights, and delete actions are tested

## 🌐 Deployment on Vercel

1. Push the project to GitHub.
2. Open Vercel and import the GitHub repository.
3. Select the project root directory.
4. Add all Firebase environment variables in Vercel project settings.
5. Click **Deploy**.
6. Test authentication and Firestore actions on the deployed URL.

## 🧮 Wellness Score

The wellness score is calculated from:

- Sleep duration
- Water intake
- Exercise minutes
- Stress level
- Energy level

The score is displayed from 0 to 100 and is intended for wellness tracking only. It is not a medical diagnosis or a replacement for professional medical advice.

## 🔒 Privacy and Safety

HerWellness handles sensitive wellness information. For a real production launch:

- Keep Firestore rules restrictive
- Collect only necessary personal data
- Avoid logging sensitive information in the browser console
- Use HTTPS in production
- Add a clear privacy policy and data deletion flow
- Do not present generated insights as medical diagnoses

## 🔮 Future Improvements

- Add calendar-based cycle history
- Add cycle length and next-period predictions
- Add charts for symptoms and mood trends
- Add CSV or PDF wellness reports
- Add reminders for daily logging
- Add edit functionality for existing entries
- Add dark mode
- Add stronger schema validation with Zod
- Add automated tests

## 👩‍💻 Author

**Neha**

Built as a full-stack health and wellness tracking project using Next.js, TypeScript, Firebase, and Tailwind CSS.

## 📄 License

This project is currently intended for learning and portfolio purposes. Add a license such as MIT if you plan to make the repository open source.