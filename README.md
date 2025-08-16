# InterviewMate 🚀

An AI-powered interview practice platform that helps you prepare for both coding and HR interviews using cutting-edge AI technology.

## ✨ Features

- **AI-Powered Questions**: Get dynamically generated coding and behavioral interview questions
- **Code Practice**: Practice coding questions with a Monaco Editor
- **HR Simulator**: Interactive AI-powered HR interview simulator with voice input
- **User Authentication**: Secure JWT-based authentication system
- **Progress Tracking**: Store and review your interview submissions
- **Voice Integration**: Use Web Speech API for hands-free practice

## 🛠️ Tech Stack

- **Frontend**: React + Vite + TailwindCSS
- **Backend**: Node.js + Express
- **Database**: MongoDB Atlas (free tier)
- **AI**: Groq API (llama3-8b-8192 model)
- **Authentication**: JWT
- **Deployment**: Vercel (frontend) + Railway (backend)

## 🚀 Quick Start

### Prerequisites

- Node.js 18+ and npm
- MongoDB Atlas account (free)
- Groq API key from [console.groq.com](https://console.groq.com)

### Local Development

1. **Clone and install dependencies**
   ```bash
   git clone <your-repo>
   cd InterviewMate
   npm run install-all
   ```

2. **Set up environment variables**
   
   Create `.env` file in `/server` directory:
   ```env
   MONGO_URI=your_mongodb_atlas_connection_string
   JWT_SECRET=your_jwt_secret_key
   GROQ_API_KEY=your_groq_api_key
   PORT=5000
   ```

3. **Seed the database**
   ```bash
   npm run seed
   ```

4. **Start development servers**
   ```bash
   npm run dev
   ```

   - Frontend: http://localhost:5173
   - Backend: http://localhost:5000

### Setting Up MongoDB Atlas

1. Go to [MongoDB Atlas](https://www.mongodb.com/atlas)
2. Create a free account and cluster
3. Create a database user with read/write permissions
4. Get your connection string from "Connect" button
5. Replace `<password>` with your actual password

### Getting Groq API Key

1. Visit [console.groq.com](https://console.groq.com)
2. Sign up for a free account
3. Navigate to API Keys section
4. Create a new API key
5. Copy the key to your `.env` file

## 📁 Project Structure

```
InterviewMate/
├── client/                 # React frontend
│   ├── src/
│   │   ├── components/    # Reusable components
│   │   ├── pages/         # Page components
│   │   ├── services/      # API calls
│   │   └── App.jsx        # Main app component
│   ├── package.json
│   └── vite.config.js
├── server/                 # Node.js backend
│   ├── routes/            # API routes
│   ├── models/            # MongoDB models
│   ├── services/          # Business logic
│   ├── middleware/        # Custom middleware
│   ├── server.js          # Express server
│   └── package.json
├── package.json            # Root package.json
└── README.md
```

## 🔐 API Endpoints

- `POST /api/auth/signup` - User registration
- `POST /api/auth/login` - User authentication
- `GET /api/questions` - Get interview questions
- `POST /api/submissions` - Submit interview answers
- `GET /api/submissions/:userId` - Get user submissions

## 🎯 Usage

1. **Sign up/Login** to your account
2. **Choose practice type**: Coding or HR
3. **For Coding**: Get AI-generated coding questions and practice in Monaco Editor
4. **For HR**: Use the AI simulator for behavioral interview practice
5. **Submit answers** and get AI-powered feedback
6. **Track progress** in your dashboard

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

## 🆘 Support

If you encounter any issues:
1. Check the console for error messages
2. Verify your environment variables
3. Ensure MongoDB Atlas is accessible
4. Check Groq API key validity

---

**Happy Interview Practice! 🎉** 