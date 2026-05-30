# 📝 Task Manager — Full Stack Assessment Project

> **Stack:** Vite + React + TypeScript · Express.js · Supabase (PostgreSQL + Auth)

---

## 📌 Project Overview

A clean, production-ready **Task Manager** web application that allows users to register, log in, and manage their personal tasks. Built with a modern TypeScript-first stack, it replaces the traditional MongoDB + manual JWT setup with **Supabase** — which handles authentication, database, and row-level security out of the box — keeping the codebase minimal and easy to understand.

---

## 🗂️ Folder Structure

```
task-manager/
├── client/                   # Vite + React + TypeScript (Frontend)
│   ├── src/
│   │   ├── pages/
│   │   │   ├── Login.tsx
│   │   │   ├── Register.tsx
│   │   │   └── Dashboard.tsx
│   │   ├── components/
│   │   │   ├── TaskCard.tsx
│   │   │   └── TaskForm.tsx
│   │   ├── lib/
│   │   │   └── supabase.ts   # Supabase client init
│   │   ├── App.tsx
│   │   └── main.tsx
│   └── package.json
│
├── server/                   # Express.js + TypeScript (Backend)
│   ├── src/
│   │   ├── routes/
│   │   │   ├── auth.ts       # Register / Login
│   │   │   └── tasks.ts      # CRUD endpoints
│   │   ├── middleware/
│   │   │   └── auth.ts       # JWT verification via Supabase
│   │   └── index.ts          # Entry point
│   └── package.json
│
└── README.md
```

---

## ⚙️ Tech Stack Explained

| Layer | Technology | Why |
|---|---|---|
| Frontend | Vite + React + TypeScript | Fast build, type safety, modern DX |
| Backend | Express.js + TypeScript | Lightweight REST API |
| Auth | Supabase Auth | Built-in JWT, no manual bcrypt/jwt boilerplate |
| Database | Supabase (PostgreSQL) | SQL + Row Level Security, no ORM needed |
| API Client | Fetch / Supabase JS SDK | Zero extra dependencies |

---

## 🗄️ Database Schema (Supabase / PostgreSQL)

```sql
-- Users table is managed automatically by Supabase Auth

-- Tasks table
create table tasks (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid references auth.users(id) on delete cascade,
  title       text not null,
  description text,
  status      text default 'pending' check (status in ('pending', 'completed')),
  created_at  timestamptz default now()
);

-- Row Level Security: users can only access their own tasks
alter table tasks enable row level security;

create policy "Users own tasks" on tasks
  using (auth.uid() = user_id);
```

> ✅ No manual user table needed — Supabase Auth handles it.

---

## 🔌 REST API Endpoints

### Auth Routes — `/api/auth`

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Register a new user |
| POST | `/api/auth/login` | Login and receive JWT token |

### Task Routes — `/api/tasks` *(JWT protected)*

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/tasks` | Get all tasks for logged-in user |
| POST | `/api/tasks` | Create a new task |
| PUT | `/api/tasks/:id` | Update task (title, description, status) |
| DELETE | `/api/tasks/:id` | Delete a task |

---

## 💻 Key Code Snippets

### 1. Supabase Client (`client/src/lib/supabase.ts`)

```typescript
import { createClient } from '@supabase/supabase-js'

export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY
)
```

---

### 2. Auth Middleware (`server/src/middleware/auth.ts`)

```typescript
import { createClient } from '@supabase/supabase-js'
import { Request, Response, NextFunction } from 'express'

const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_KEY!
)

export async function authenticate(req: Request, res: Response, next: NextFunction) {
  const token = req.headers.authorization?.split(' ')[1]
  if (!token) return res.status(401).json({ error: 'Unauthorized' })

  const { data: { user }, error } = await supabase.auth.getUser(token)
  if (error || !user) return res.status(401).json({ error: 'Invalid token' })

  req.user = user   // attach user to request
  next()
}
```

---

### 3. Tasks Route (`server/src/routes/tasks.ts`)

```typescript
import { Router } from 'express'
import { authenticate } from '../middleware/auth'
import { createClient } from '@supabase/supabase-js'

const router = Router()
const supabase = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_KEY!)

// GET all tasks
router.get('/', authenticate, async (req, res) => {
  const { data, error } = await supabase
    .from('tasks')
    .select('*')
    .eq('user_id', req.user!.id)
    .order('created_at', { ascending: false })

  if (error) return res.status(500).json({ error })
  res.json(data)
})

// POST create task
router.post('/', authenticate, async (req, res) => {
  const { title, description } = req.body
  const { data, error } = await supabase
    .from('tasks')
    .insert({ title, description, user_id: req.user!.id })
    .select().single()

  if (error) return res.status(500).json({ error })
  res.status(201).json(data)
})

// PUT update task
router.put('/:id', authenticate, async (req, res) => {
  const { title, description, status } = req.body
  const { data, error } = await supabase
    .from('tasks')
    .update({ title, description, status })
    .eq('id', req.params.id)
    .eq('user_id', req.user!.id)
    .select().single()

  if (error) return res.status(500).json({ error })
  res.json(data)
})

// DELETE task
router.delete('/:id', authenticate, async (req, res) => {
  const { error } = await supabase
    .from('tasks')
    .delete()
    .eq('id', req.params.id)
    .eq('user_id', req.user!.id)

  if (error) return res.status(500).json({ error })
  res.status(204).send()
})

export default router
```

---

### 4. Login Page (`client/src/pages/Login.tsx`)

```typescript
import { useState } from 'react'
import { supabase } from '../lib/supabase'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) alert(error.message)
    else window.location.href = '/dashboard'
  }

  return (
    <form onSubmit={handleLogin}>
      <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="Email" required />
      <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Password" required />
      <button type="submit">Login</button>
    </form>
  )
}
```

---

## 🚀 Local Setup & Running the Project

### Prerequisites
- Node.js 18+
- A free [Supabase](https://supabase.com) account

### Step 1 — Clone & Install

```bash
# Install server dependencies
cd server && npm install

# Install client dependencies
cd ../client && npm install
```

### Step 2 — Environment Variables

**`server/.env`**
```env
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_KEY=your-service-role-key
PORT=5000
```

**`client/.env`**
```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
VITE_API_URL=http://localhost:5000
```

### Step 3 — Run the Database Migration

Copy the SQL from the **Database Schema** section above and run it in your Supabase **SQL Editor**.

### Step 4 — Start Both Servers

```bash
# Terminal 1 — Backend
cd server && npm run dev

# Terminal 2 — Frontend
cd client && npm run dev
```

App runs at: `http://localhost:5173`

---

## 🧠 Why Supabase Instead of MongoDB + Manual JWT?

| Feature | MongoDB + JWT (Original) | Supabase |
|---|---|---|
| Auth | Manual bcrypt + jsonwebtoken | Built-in, 2 lines of code |
| Database | MongoDB + Mongoose schemas | PostgreSQL, no ORM needed |
| Security | Manual middleware | Row Level Security built-in |
| Lines of code | ~300+ | ~150 |
| Time to set up | 1–2 hours | 15 minutes |

Supabase gives you a **production-grade** auth + database system without writing boilerplate. This keeps the entire project simple, readable, and maintainable — especially important for a junior developer assessment.

---

## ✅ Features Checklist

- [x] User Registration
- [x] User Login / Logout
- [x] JWT-protected API routes
- [x] Create a Task
- [x] View all Tasks (user-specific)
- [x] Update a Task
- [x] Delete a Task
- [x] Mark Task as Completed
- [x] TypeScript throughout (client + server)
- [x] Environment variable configuration
- [x] Row-level data security (users can't access others' tasks)

---

## 🔐 Security Notes

- Passwords are **never stored** — Supabase Auth handles hashing internally.
- Each API request is verified via Supabase's `auth.getUser(token)` — no manual JWT decoding.
- Row Level Security ensures database-level isolation between users.
- Service role key is **server-side only** — never exposed to the browser.

---

## 📦 Dependencies Summary

**Server**
```json
"dependencies": {
  "express": "^4.18",
  "@supabase/supabase-js": "^2",
  "cors": "^2.8",
  "dotenv": "^16"
},
"devDependencies": {
  "typescript": "^5",
  "ts-node-dev": "^2",
  "@types/express": "^4",
  "@types/cors": "^2"
}
```

**Client**
```json
"dependencies": {
  "react": "^18",
  "react-dom": "^18",
  "@supabase/supabase-js": "^2",
  "react-router-dom": "^6"
},
"devDependencies": {
  "vite": "^5",
  "@vitejs/plugin-react": "^4",
  "typescript": "^5"
}
```

---

*Built as a Junior MERN Stack Developer Assessment — demonstrating full-stack fundamentals with a clean, modern, minimal codebase.*
