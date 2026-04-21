# Workspace Auth — Full Stack

React (Vite) + Express + MongoDB + Gmail SMTP

---

## Project Structure

```
workspace-auth/
├── backend/
│   ├── config/db.js
│   ├── controllers/authController.js
│   ├── middleware/auth.js, validate.js, rateLimiter.js
│   ├── models/User.js, OtpVerification.js, RefreshToken.js
│   ├── routes/auth.js
│   ├── services/emailService.js
│   ├── utils/tokens.js, otp.js
│   ├── server.js
│   ├── .env.example
│   └── package.json
└── frontend/
    ├── src/
    │   ├── pages/SignUp.jsx, SignIn.jsx, VerifyOtp.jsx, Dashboard.jsx
    │   ├── components/AuthPanel.jsx, ProtectedRoute.jsx
    │   ├── context/AuthContext.jsx
    │   ├── hooks/usePasswordStrength.js
    │   ├── services/api.js
    │   ├── App.jsx, main.jsx, index.css
    ├── index.html
    ├── vite.config.js
    └── package.json
```

---

## Quick Setup

### 1 — Gmail App Password (one-time setup)
1. Go to your Google Account → **Security** → **2-Step Verification** (must be ON)
2. Search for **"App passwords"** in Google Account settings
3. Create one for **Mail** → Copy the 16-character password

### 2 — Backend

```bash
cd backend
npm install
cp .env.example .env
```

Edit `.env`:
```
MONGO_URI=mongodb://localhost:27017/workspace_auth
JWT_SECRET=any_random_32+_character_string
REFRESH_TOKEN_SECRET=another_random_32+_character_string
SMTP_USER=your_gmail@gmail.com
SMTP_PASS=xxxx xxxx xxxx xxxx     # 16-char App Password (spaces OK)
EMAIL_FROM=Workspace <your_gmail@gmail.com>
```

```bash
npm run dev
# ✅ Server on http://localhost:5000
```

### 3 — Frontend

```bash
cd frontend
npm install
npm run dev
# ✅ App on http://localhost:5173
```

Open **http://localhost:5173** — done.

---

## API Routes

| Method | Route                  | Auth     | Description              |
|--------|------------------------|----------|--------------------------|
| POST   | /api/auth/register     | Public   | Register (sends OTP)     |
| POST   | /api/auth/verify-otp   | Public   | Verify OTP, activate     |
| POST   | /api/auth/resend-otp   | Public   | Resend OTP               |
| POST   | /api/auth/login        | Public   | Login                    |
| POST   | /api/auth/refresh      | Cookie   | Refresh access token     |
| POST   | /api/auth/logout       | Public   | Logout, revoke token     |
| GET    | /api/auth/me           | Bearer   | Get current user         |

---

## User Flows

**Sign-up:**
`/signup` → fill form → OTP sent to email → `/verify-otp` → enter 6 digits → auto redirect to `/dashboard`

**Sign-in:**
`/login` → email + password → redirect to `/dashboard`

**OTP auto-submit:**
Paste or type all 6 digits and verification fires automatically — no button needed.

**Unverified login attempt:**
Entering correct credentials for a pending account redirects straight to `/verify-otp`.

**Session restore:**
On page reload, the app calls `/api/auth/me` using the stored access token. If expired, the Axios interceptor calls `/api/auth/refresh` using the HttpOnly cookie automatically.

---

## Security Notes

- Passwords hashed with **bcrypt** (cost 12)
- OTPs hashed with **bcrypt** before storage — never plaintext
- Login uses **constant-time** comparison — no timing-based user enumeration
- Access tokens: **15 min JWT**, Refresh tokens: **7 day HttpOnly cookie**
- Refresh tokens are **rotated on every use** and stored server-side for revocation
- Rate limits on every auth endpoint
- Generic error messages prevent leaking account existence
