# CargoShare — The Airbnb for Cargo Space

A logistics marketplace that allows small exporters to discover and book unused space in partially filled cargo containers.

![CargoShare](https://img.shields.io/badge/Status-MVP-orange) ![Node](https://img.shields.io/badge/Node.js-18+-green) ![Next.js](https://img.shields.io/badge/Next.js-15-blue)

## 🏗️ Architecture

```
cargoshare/
├── backend/               # Node.js + Express API
│   ├── models/            # Mongoose models (User, Container, Booking, Message)
│   ├── routes/            # Auth, Containers, Bookings, Payments, Admin, Messages
│   ├── middleware/         # JWT auth, role-based access, error handler
│   ├── socket/            # Socket.IO (real-time chat + container updates)
│   ├── utils/             # Pricing engine, Haversine AI, Lock manager
│   ├── server.js          # Entry point
│   └── seed.js            # Sample data
├── frontend/              # Next.js 15 + Tailwind CSS
│   └── src/
│       ├── app/           # Pages (landing, auth, dashboards, marketplace, chat)
│       ├── components/    # DashboardLayout
│       └── lib/           # API client, Auth context
└── README.md
```

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- MongoDB (local or Atlas)

### 1. Clone & Install

```bash
cd cargoshare

# Backend
cd backend
npm install
cp .env.example .env   # Edit with your MongoDB URI

# Frontend
cd ../frontend
npm install
```

### 2. Configure Environment

**Backend `.env`:**
```env
PORT=5000
MONGO_URI=mongodb+srv://<user>:<pass>@cluster.mongodb.net/cargoshare
JWT_SECRET=your_secret_key
JWT_EXPIRE=7d
RAZORPAY_KEY_ID=rzp_test_xxx
RAZORPAY_KEY_SECRET=xxx
FRONTEND_URL=http://localhost:3000
```

### 3. Seed Database

```bash
cd backend
npm run seed
```

### 4. Run Development

```bash
# Terminal 1 — Backend
cd backend
npm run dev

# Terminal 2 — Frontend
cd frontend
npm run dev
```

Open http://localhost:3000

## 👤 Demo Accounts

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@cargoshare.com | admin123 |
| Trader | trader1@cargoshare.com | trader123 |
| Trader | trader2@cargoshare.com | trader123 |
| LSP | lsp1@cargoshare.com | lsp123 |
| LSP | lsp2@cargoshare.com | lsp123 |

## 📡 API Endpoints

### Auth
- `POST /api/auth/register` — Register (trader instant, LSP pending)
- `POST /api/auth/login` — JWT login
- `GET /api/auth/me` — Current user
- `POST /api/auth/verify-otp` — OTP verification

### Containers
- `GET /api/containers` — List with filters
- `GET /api/containers/nearby?lat=X&lng=Y` — Geo search (2dsphere)
- `GET /api/containers/recommended?lat=X&lng=Y` — AI recommendations
- `GET /api/containers/:id` — Detail with 10×10 grid
- `POST /api/containers` — Create (LSP only)

### Bookings
- `POST /api/bookings` — Reserve with 5-min lock
- `GET /api/bookings` — User's bookings
- `PUT /api/bookings/:id/confirm` — Confirm after payment
- `PUT /api/bookings/:id/cancel` — Cancel & release space

### Payments
- `POST /api/payments/create-order` — Razorpay order
- `POST /api/payments/verify` — Verify signature
- `GET /api/payments/invoice/:bookingId` — Invoice

### Admin
- `GET /api/admin/lsp-applications` — Pending LSPs
- `PUT /api/admin/lsp/:id/approve` — Approve
- `PUT /api/admin/lsp/:id/reject` — Reject
- `GET /api/admin/analytics` — Platform stats

### WebSocket Events
- `container:join/leave` — Subscribe to container updates
- `container:updated` — Real-time space changes
- `chat:send_message/receive_message` — Messaging
- `chat:typing/stop_typing` — Typing indicators

## 🧠 Key Technical Features

- **Atomic Booking**: `findOneAndUpdate` with `$gte` condition prevents race conditions
- **Lock System**: 5-min TTL with cron sweep (60s) + setTimeout backup
- **Dynamic Pricing**: `price = base × (1 + occupancy² × 0.5)` — quadratic curve
- **AI Scoring**: Haversine distance (40%) + price (35%) + time proximity (25%)
- **Geo Queries**: MongoDB 2dsphere index for `$nearSphere` searches

## 🚢 Deployment

### Frontend → Vercel
```bash
cd frontend
vercel --prod
```
Set env: `NEXT_PUBLIC_API_URL=https://your-backend.onrender.com/api`

### Backend → Render
1. Create Web Service pointing to `backend/`
2. Build: `npm install`
3. Start: `node server.js`
4. Set all env variables from `.env`

### Database → MongoDB Atlas
1. Create free M0 cluster
2. Get connection string
3. Set as `MONGO_URI` in backend env
