# InterviewMate 🚀

An AI-powered interview practice platform that helps you ace both technical and HR interviews. Practice with dynamically generated questions, get real-time AI feedback, analyze your speech, and track your growth — all in one place.

## ✨ Features

- **AI-Powered Interviews**: Fully customizable interview sessions with AI-generated technical and behavioral questions
- **Real-Time Evaluation**: Get instant AI feedback, scores, and improvement suggestions after each answer
- **Resume Analysis**: Upload your resume (PDF) for AI-extracted skill assessment and personalized roadmaps
- **Speech Analytics**: Voice input support with WPM tracking, filler word detection, and confidence scoring
- **Learning Path**: Personalized AI-generated learning plans based on your weak topics and performance history
- **Analytics Dashboard**: Rich charts showing your progress, category scores, and performance trends over time
- **Gamification**: XP points, levels, streaks, and achievements to keep you motivated
- **User Profiles**: Track target role, experience level, LinkedIn/GitHub links, and interview history
- **Secure Auth**: JWT-based authentication with access + refresh token rotation

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | React 18 + Vite + TailwindCSS |
| **UI/UX** | Framer Motion, Lucide React, Recharts, Monaco Editor |
| **Backend** | Node.js + Express |
| **Database** | MySQL via Prisma ORM |
| **AI** | Groq API (`llama-3.3-70b-versatile`) / Google Gemini 2.0 Flash |
| **Auth** | JWT (access + refresh tokens) |
| **File Handling** | Multer + pdf-parse (resume upload) |
| **Deployment** | Vercel (frontend) + Railway / Render (backend) |

## 🚀 Quick Start

### Prerequisites

- Node.js 18+ and npm
- MySQL database (local or hosted, e.g. PlanetScale, Railway)
- Groq API key from [console.groq.com](https://console.groq.com)

### 1. Clone & Install

```bash
git clone <your-repo>
cd InterviewMate
npm run install-all
```

### 2. Configure Environment Variables

Create a `.env` file inside the `/server` directory:

```env
# Database (MySQL via Prisma)
DATABASE_URL="mysql://USER:PASSWORD@HOST:PORT/interviewmate_db"

# JWT
JWT_SECRET=your_jwt_secret_key
JWT_REFRESH_SECRET=your_jwt_refresh_secret_key
JWT_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d

# AI Provider (use at least one)
GROQ_API_KEY=your_groq_api_key
# GEMINI_API_KEY=your_gemini_api_key   # optional fallback

# Server
PORT=5034
NODE_ENV=development

# Frontend URL (for CORS)
FRONTEND_URL=http://localhost:5173
```

### 3. Set Up the Database

Run Prisma migrations to create all tables:

```bash
cd server
npx prisma migrate deploy
```

Or push the schema directly (for development):

```bash
cd server
npx prisma db push
```

### 4. Seed the Database *(Optional)*

```bash
npm run seed
```

### 5. Start Development Servers

```bash
npm run dev
```

| Service | URL |
|---|---|
| Frontend | http://localhost:5173 |
| Backend API | http://localhost:5034 |
| Health Check | http://localhost:5034/health |

## 📁 Project Structure

```
InterviewMate/
├── client/                     # React frontend (Vite)
│   ├── src/
│   │   ├── components/         # Reusable UI components (Navbar, LoadingSpinner, etc.)
│   │   ├── contexts/           # React context (AuthContext)
│   │   ├── pages/              # Page components
│   │   │   ├── Landing.jsx
│   │   │   ├── Login.jsx / Signup.jsx
│   │   │   ├── Dashboard.jsx
│   │   │   ├── InterviewSetup.jsx
│   │   │   ├── InterviewScreen.jsx
│   │   │   ├── InterviewResults.jsx
│   │   │   ├── ResumePage.jsx
│   │   │   ├── Analytics.jsx
│   │   │   ├── History.jsx
│   │   │   ├── LearningPath.jsx
│   │   │   └── Profile.jsx
│   │   ├── services/           # Axios API call helpers
│   │   ├── utils/              # Utility functions
│   │   ├── App.jsx             # Router & layout
│   │   └── main.jsx            # Entry point
│   ├── index.html
│   ├── tailwind.config.js
│   └── vite.config.js
├── server/                     # Node.js + Express backend
│   ├── routes/
│   │   ├── auth.js             # Signup, login, refresh token
│   │   ├── interviews.js       # Interview session management & AI generation
│   │   ├── resume.js           # Resume upload, parsing, AI analysis
│   │   └── analytics.js        # Performance data & statistics
│   ├── middleware/             # Auth middleware, error handlers
│   ├── models/                 # Legacy Mongoose models (unused)
│   ├── lib/
│   │   └── prisma.js           # Prisma client singleton
│   ├── prisma/
│   │   ├── schema.prisma       # Database schema
│   │   └── migrations/         # Prisma migration history
│   ├── services/               # AI service logic (Groq/Gemini)
│   ├── seed.js                 # Database seeder
│   └── server.js               # Express app entry point
├── package.json                # Root scripts (concurrently)
└── README.md
```

## 🔐 API Endpoints

### Auth — `/api/auth`
| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/signup` | Register a new user |
| `POST` | `/login` | Login and receive tokens |
| `POST` | `/refresh` | Refresh access token |
| `POST` | `/logout` | Invalidate refresh token |

### Interviews — `/api/interviews`
| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/` | Create a new interview session |
| `GET` | `/` | List all interviews for the user |
| `GET` | `/:id` | Get a specific interview |
| `POST` | `/:id/start` | Start the interview & generate questions |
| `POST` | `/:id/respond` | Submit an answer for AI evaluation |
| `POST` | `/:id/complete` | Complete the interview session |
| `GET` | `/:id/results` | Get full results & scores |

### Resume — `/api/resume`
| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/upload` | Upload and parse a PDF resume |
| `GET` | `/` | Get the user's latest parsed resume |
| `GET` | `/roadmap` | Get AI-generated skill roadmap |

### Analytics — `/api/analytics`
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/overview` | Summary stats and scores |
| `GET` | `/trends` | Performance trends over time |
| `GET` | `/learning-path` | Get personalized learning path |

## 🎯 Usage Flow

1. **Sign up / Log in** to your account
2. **Dashboard** — view your stats, streaks, and recent activity
3. **Setup Interview** — choose role, company, difficulty, and question types
4. **Interview Screen** — answer AI questions via text or voice; get follow-up questions
5. **Results** — see per-question scores, AI comments, and model answers
6. **Resume** — upload your PDF to get skill assessments and a tailored roadmap
7. **Learning Path** — follow your personalized daily study plan
8. **Analytics** — track your improvement with charts and category breakdowns

## 🗄️ Database Schema (Key Models)

| Model | Description |
|---|---|
| `User` | Auth, XP, level, streak, stats |
| `Profile` | Avatar, bio, target role, experience |
| `Interview` | Session with role, company, difficulty, scores |
| `Question` | AI-generated questions with categories (Technical, HR, DSA, etc.) |
| `Response` | User answers with AI scores, STAR analysis, speech analytics |
| `Resume` | Parsed PDF with skills, experience, projects, AI roadmap |
| `Achievement` | Badges and rewards |
| `LearningPath` | AI-generated weak/strong topics and daily goals |

## 🔑 Getting a Groq API Key

1. Visit [console.groq.com](https://console.groq.com)
2. Sign up for a free account
3. Go to **API Keys** and create a new key
4. Add it to `server/.env` as `GROQ_API_KEY`

> The platform defaults to `llama-3.3-70b-versatile`. You can override this via `GROQ_MODEL` in your `.env`.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/my-feature`)
3. Commit your changes
4. Open a pull request

## 🆘 Troubleshooting

| Issue | Fix |
|---|---|
| DB connection error | Check `DATABASE_URL` format and that MySQL is running |
| AI not responding | Verify `GROQ_API_KEY` is valid at [console.groq.com](https://console.groq.com) |
| CORS errors | Ensure `FRONTEND_URL` in `.env` matches your dev server URL |
| Prisma migration errors | Run `npx prisma generate` then `npx prisma db push` |
| Port conflicts | Change `PORT` in `server/.env` (default: `5034`) |

---

**Happy Interview Practice! 🎉**