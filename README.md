# InternHub — MERN Stack Intern Management Portal

## Project Structure

```
InternHub/
├── server/                  ← Node.js + Express backend
│   ├── models/              ← MongoDB Mongoose schemas
│   │   ├── User.js
│   │   ├── Assignment.js
│   │   ├── Submission.js
│   │   ├── Message.js
│   │   └── Feedback.js
│   ├── routes/              ← API route handlers
│   │   ├── auth.js
│   │   ├── intern.js
│   │   ├── admin.js
│   │   ├── submissions.js
│   │   ├── messages.js
│   │   └── feedback.js
│   ├── middleware/
│   │   └── authMiddleware.js ← JWT verification + role guard
│   ├── uploads/             ← Uploaded project files (auto-created)
│   ├── .env.example         ← Copy this to .env and fill in values
│   ├── package.json
│   └── server.js            ← Express entry point + Socket.io
│
└── client/                  ← React + Vite frontend
    ├── src/
    │   ├── api/
    │   │   └── axios.js     ← Axios instance with JWT interceptor
    │   ├── context/
    │   │   └── AuthContext.jsx ← Login/logout state
    │   ├── components/
    │   │   ├── Navbar.jsx
    │   │   ├── UploadBox.jsx   ← File upload with progress bar
    │   │   ├── ChatBox.jsx     ← Real-time Q&A with Socket.io
    │   │   ├── Timetable.jsx   ← Color-coded submission table
    │   │   ├── SubmissionChart.jsx ← Recharts bar chart
    │   │   └── FeedbackBox.jsx
    │   ├── pages/
    │   │   ├── SignUp.jsx
    │   │   ├── SignIn.jsx
    │   │   ├── AdminLogin.jsx
    │   │   ├── InternDashboard.jsx
    │   │   ├── AdminDashboard.jsx
    │   │   └── InternDetail.jsx
    │   ├── App.jsx           ← Routes + route guards
    │   ├── main.jsx
    │   └── index.css         ← Tailwind + custom components
    ├── index.html
    ├── vite.config.js
    ├── tailwind.config.js
    └── package.json
```

---

## Step-by-Step Setup in VS Code

### STEP 1 — Prerequisites
Make sure these are installed on your machine:
- Node.js (v18 or above) → https://nodejs.org
- MongoDB (local) → https://www.mongodb.com/try/download/community
  OR use MongoDB Atlas (free cloud) → https://cloud.mongodb.com
- VS Code → https://code.visualstudio.com

---

### STEP 2 — Open the project in VS Code
```
Open VS Code → File → Open Folder → select the InternHub folder
```

---

### STEP 3 — Set up the Server

Open a terminal in VS Code (Ctrl + ` or Terminal → New Terminal):

```bash
cd server
npm install
```

Then copy the environment file:
```bash
cp .env.example .env
```

Open `server/.env` and fill in your values:
```
MONGO_URI=mongodb://localhost:27017/internhub
JWT_SECRET=change_this_to_a_long_random_string
PORT=5000
FRONTEND_URL=http://localhost:5173
```

If using MongoDB Atlas, replace MONGO_URI with your Atlas connection string.

Start the server:
```bash
npm run dev
```

You should see:
```
MongoDB connected
Default admin seeded — EMP001 / admin123 / MERN Stack
Server running on port 5000
```

---

### STEP 4 — Set up the Client

Open a **second terminal** in VS Code:

```bash
cd client
npm install
npm run dev
```

You should see:
```
VITE v4.x.x  ready in XXXms
➜  Local:   http://localhost:5173/
```

---

### STEP 5 — Open the App

Go to: **http://localhost:5173**

---

### STEP 6 — Test the App

**Test Intern Flow:**
1. Go to `/signup` → Register as an intern
2. Go to `/signin` → Log in
3. Upload a project, ask a question, check your timetable

**Test Admin Flow:**
1. Go to `/admin-login`
2. Employee ID: `EMP001`
3. Secret Code: `admin123`
4. Domain: `MERN Stack`
5. View interns, download files, reply to questions, add feedback

---

### STEP 7 — Seed Assignments (Optional)

To add assignments for interns to submit against, use a tool like Postman or Thunder Client (VS Code extension):

```
POST http://localhost:5000/api/admin/assignments
Authorization: Bearer <admin_token>
Content-Type: application/json

{
  "weekNumber": 1,
  "title": "Build a REST API with Express",
  "deadline": "2024-12-31T23:59:59.000Z",
  "domain": "MERN Stack",
  "description": "Create a basic Express server with CRUD endpoints"
}
```

---

## VS Code Extensions (Recommended)

Install these for a better experience:
- **ES7+ React/Redux/React-Native snippets** — faster React code
- **Tailwind CSS IntelliSense** — autocomplete for Tailwind classes
- **Thunder Client** — test API endpoints inside VS Code
- **MongoDB for VS Code** — view your database inside VS Code
- **Prettier** — auto-format your code

---

## Default Admin Credentials

| Field       | Value        |
|-------------|--------------|
| Employee ID | EMP001       |
| Secret Code | admin123     |
| Domain      | MERN Stack   |

> Change these in `server/server.js` → `seedAdmin()` function before deploying.

---

## API Summary

| Method | Route | Role | Description |
|--------|-------|------|-------------|
| POST | /api/auth/signup | Public | Intern registration |
| POST | /api/auth/login | Public | Intern login |
| POST | /api/auth/admin-login | Public | Admin login |
| GET | /api/intern/dashboard | Intern | Dashboard data |
| GET | /api/intern/assignments | Intern | Assignments list |
| POST | /api/submissions | Intern | Upload project |
| GET | /api/submissions/:id | Any | Get submissions |
| POST | /api/messages | Any | Send message |
| GET | /api/messages/:internId | Any | Get chat thread |
| POST | /api/feedback | Any | Submit feedback |
| GET | /api/admin/interns | Admin | All interns |
| GET | /api/admin/intern/:id | Admin | Intern detail |
| GET | /api/admin/intern/:id/file/:subId | Admin | Download file |
| POST | /api/admin/assignments | Admin | Create assignment |
| PUT | /api/admin/submission/:id/feedback | Admin | Add feedback |
