# CloudVault — Secure Cloud-Based File Storage System

CloudVault is a full-stack SaaS cloud storage application built with **React, Vite, Tailwind CSS, Node.js, Express.js, and Supabase (Storage, Authentication, and PostgreSQL)**. Users can register, log in, upload files via drag-and-drop into a **private cloud storage bucket**, search and filter files, download files via **temporary signed URLs**, delete files, and inspect real-time storage analytics.

> **Cloud Storage Provider Note:** CloudVault uses **Supabase Storage** (`cloudvault-files` private bucket) and **Supabase PostgreSQL** instead of AWS S3 because university AWS Learner Lab environments restrict `s3:CreateBucket`, `iam:ListUsers`, and `iam:ListRoles`. Supabase provides S3-compatible object storage, built-in JWT authentication, and PostgreSQL Row Level Security (RLS) on the free tier.

---

## 1. Architecture Overview

```
┌────────────────────────┐       JWT + HTTPS       ┌──────────────────────────────┐
│   React + Vite Client  │ ──────────────────────▶ │   Express.js REST API        │
│   (Vercel / localhost) │                         │   (Render / localhost:5000)  │
└───────────┬────────────┘                         └──────────────┬───────────────┘
            │                                                     │
            │ Supabase Auth (Login / Signup / Session)            │ Service Role + Verified UID
            ▼                                                     ▼
┌─────────────────────────────────────────────────────────────────────────────────┐
│                              Supabase Cloud Platform                            │
│  ┌──────────────────────┐  ┌────────────────────────┐  ┌──────────────────────┐ │
│  │  Supabase Auth       │  │  PostgreSQL ('files')  │  │  Supabase Storage    │ │
│  │  (JWT + Users)       │  │  with RLS Policies     │  │  'cloudvault-files'  │ │
│  └──────────────────────┘  └────────────────────────┘  │  (PRIVATE Bucket)    │ │
│                                                        └──────────────────────┘ │
└─────────────────────────────────────────────────────────────────────────────────┘
```

### How It Works (System Workflow)
1. **Authentication:** The React frontend signs users up / in via **Supabase Auth** and receives a short-lived **JWT access token**.
2. **Authenticated API Requests:** Every API request from the frontend attaches `Authorization: Bearer <token>`.
3. **Server-Side Verification:** The Express middleware (`authMiddleware.js`) verifies the JWT using `supabaseAdmin.auth.getUser(token)` and extracts `req.user.id`. Client-supplied user IDs or storage paths are never trusted.
4. **Cloud Upload:** Multer holds the validated file temporarily in RAM (`memoryStorage`), checks file extension, MIME type, size limit (25 MB), and user quota (100 MB), then streams it to Supabase Storage under `<user_id>/<uuid>-<sanitized_name>`. Metadata is saved to the `files` PostgreSQL table (with automatic storage rollback if DB insert fails).
5. **Secure Download:** When a user requests a download, the server checks `id` AND `user_id` ownership in PostgreSQL, then generates a **60-second temporary signed URL** from the private `cloudvault-files` bucket.
6. **Deletion:** Ownership is verified in PostgreSQL before deleting both the object in Supabase Storage and its metadata row.

---

## 2. Project Structure

```
CloudVault/
├── client/                     # React + Vite + Tailwind CSS frontend
│   ├── src/
│   │   ├── components/         # DashboardLayout, FileDropzone, FileListTable, StorageDistributionChart, etc.
│   │   ├── context/            # AuthContext, ToastContext
│   │   ├── hooks/              # useDebounce
│   │   ├── pages/              # Login, Register, Dashboard, MyFiles, Analytics, Settings
│   │   ├── services/           # supabaseClient.js, api.js
│   │   ├── utils/              # formatters.js
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example
│   ├── vercel.json
│   └── package.json
├── server/                     # Node.js + Express backend
│   ├── src/
│   │   ├── config/             # env.js, supabase.js
│   │   ├── controllers/        # fileController.js
│   │   ├── middleware/         # authMiddleware.js, uploadMiddleware.js
│   │   ├── routes/             # fileRoutes.js, healthRoutes.js
│   │   ├── services/           # storageService.js
│   │   ├── utils/              # fileHelpers.js
│   │   └── server.js
│   ├── .env.example
│   └── package.json
├── supabase/
│   └── schema.sql              # Complete SQL for 'files' table, private bucket & RLS policies
├── render.yaml                 # Render deployment blueprint
└── README.md
```

---

## 3. Features

- **Authentication & Session Persistence:** Registration, login, logout, profile updates, password updates, and protected routes via Supabase Auth.
- **Real Cloud File Uploads:** Drag-and-drop or file picker upload with real-time progress bar, storing files in a private Supabase Storage bucket.
- **Validation & Quotas:** Validates file extension, MIME type, per-file size limit (25 MB), and per-user storage quota (100 MB).
- **File Management:** Search by name (debounced), filter by category (Documents, Images, Archives, Other), sort by date/size/name, and confirm-before-delete modal.
- **Private Bucket + Signed URLs:** Bucket is never public; downloads use 60-second expiring signed URLs after verifying ownership.
- **Live Analytics Dashboard:** Real-time counts, storage usage meter, SVG donut storage distribution chart, and largest-files breakdown.
- **Responsive Dark SaaS UI:** Deep navy theme with indigo/violet accents, mobile drawer navigation, empty states, and toast notifications.

---

## 4. Setup Instructions (Local Execution)

### Step 1: Configure Supabase
1. Create a free project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** in your Supabase Dashboard, paste the entire contents of `supabase/schema.sql`, and click **Run**.
   - This creates the `public.files` table, enables Row Level Security (RLS), creates the private `cloudvault-files` bucket, and applies per-user storage isolation policies.
3. Go to **Project Settings → API** and copy:
   - `Project URL`
   - `anon public` key
   - `service_role` secret key (**keep this strictly in `server/.env`!**)
4. *(Optional for faster demo)* In **Authentication → Providers → Email**, you can disable **Confirm email** so new showcase accounts log in immediately without waiting for an email verification link.

### Step 2: Configure Environment Variables
1. Create `server/.env` from `server/.env.example`:
   ```env
   PORT=5000
   NODE_ENV=development
   CLIENT_URL=http://localhost:5173
   SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
   SUPABASE_ANON_KEY=YOUR_ANON_KEY
   SUPABASE_SERVICE_ROLE_KEY=YOUR_SERVICE_ROLE_KEY
   SUPABASE_BUCKET=cloudvault-files
   MAX_USER_STORAGE_MB=100
   MAX_FILE_SIZE_MB=25
   ```
2. Create `client/.env` from `client/.env.example`:
   ```env
   VITE_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
   VITE_SUPABASE_ANON_KEY=YOUR_ANON_KEY
   VITE_API_URL=http://localhost:5000/api
   ```

### Step 3: Install & Run
Open two terminals:

**Terminal 1 (Backend):**
```bash
cd server
npm install
npm run dev
```
The API starts at `http://localhost:5000`. Verify with `http://localhost:5000/api/health`.

**Terminal 2 (Frontend):**
```bash
cd client
npm install
npm run dev
```
Open `http://localhost:5173` in your browser.

---

## 5. Deployment Guide

### Backend on Render
1. Push your repository to GitHub (`.gitignore` ensures `.env` and `node_modules` are excluded).
2. Create a new **Web Service** on Render pointing to the `server` root directory.
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
3. Add all environment variables from `server/.env.example` in Render's Environment tab (set `CLIENT_URL` to your Vercel frontend URL).

### Frontend on Vercel
1. Import the repository on Vercel and set **Root Directory** to `client`.
2. Add `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, and `VITE_API_URL` (pointing to `https://your-render-app.onrender.com/api`).
3. Deploy (`client/vercel.json` handles React Router fallback rewrites automatically).

---

## 6. Limitations & Future Improvements

### Current Limitations
- Single-file-at-a-time sequential queue during multi-file drops (keeps progress tracking simple and avoids memory spikes on free-tier servers).
- No folder hierarchy or file sharing links between different users yet.
- Free-tier Render instances sleep after 15 minutes of inactivity (first request may take ~30 seconds).

### Future Improvements
- Folder / workspace organization and file renaming.
- Time-limited password-protected public share links.
- In-browser file preview modal for PDFs and images.
- Client-side end-to-end encryption (zero-knowledge vault).

---

## 7. Viva Questions & Answers (For Showcase Prep)

1. **Q: Why did you store files in Supabase Storage instead of your Node.js server's local disk?**
   - **A:** Cloud hosting platforms like Render use ephemeral filesystems—any files saved locally are wiped when the server restarts or redeploys. Storing files in Supabase Storage ensures durability, scalability, and separation between compute (Express) and object storage.
2. **Q: Why is the `cloudvault-files` bucket private instead of public?**
   - **A:** If a bucket is public, anyone who guesses or leaks a URL can download sensitive files without logging in. By keeping the bucket private, files can only be accessed via temporary **Signed URLs** that expire after 60 seconds and are generated only after verifying user ownership.
3. **Q: How do you prevent User A from deleting or downloading User B's files?**
   - **A:** Every API request requires a valid Supabase JWT token. Our `authMiddleware` extracts the verified `req.user.id` from the token—never from the request body—and every database query checks `.eq('id', fileId).eq('user_id', req.user.id)`. In addition, PostgreSQL Row Level Security (RLS) enforces `auth.uid() = user_id` at the database layer.
4. **Q: Why do you keep `SUPABASE_SERVICE_ROLE_KEY` only on the backend?**
   - **A:** The `service_role` key bypasses Row Level Security. If placed in React frontend code, anyone could inspect the browser bundle and gain admin access to the entire database. Only the public `anon` key is safe in the frontend.
5. **Q: How does Multer handle uploads without writing to disk?**
   - **A:** We configured `multer.memoryStorage()`, which holds the uploaded file briefly in a RAM `Buffer` after checking file size and extension, then uploads that buffer straight to Supabase Storage.
6. **Q: Why did you choose Supabase Storage instead of AWS S3?**
   - **A:** Our university AWS Learner Lab environment restricts `s3:CreateBucket` and IAM permissions, whereas Supabase provides real cloud object storage, authentication, and PostgreSQL with RLS out of the box on a free tier.
