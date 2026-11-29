# CanteenQ – Canteen Ordering with Live Token

Students pre-order food, pick a **pick-up time slot** and get a **token number**, so they skip the queue.
Canteen staff move orders through **placed → preparing → ready**, and students see each change **live** (Socket.IO).

**Stack:** MongoDB · Express · React (Vite) · Node.js
**Backend:** express, mongoose, dotenv, bcrypt, jsonwebtoken, socket.io
**Frontend:** react, react-router-dom, Fetch API, Context API, socket.io-client

## Features

| Feature | Where |
|---|---|
| Register / login with JWT **access + refresh tokens** (refresh tokens rotate; only a hash is stored); passwords hashed with **bcrypt** | `server/src/controllers/authController.js`, `client/src/api.js` |
| Roles **student, staff, admin** with RBAC middleware (`protect`, `authorize(...)`) | `server/src/middleware/auth.js` |
| Menu CRUD with price and availability (staff) | `StaffMenu.jsx`, `menuController.js` |
| Order placement – **total calculated on the server** from DB prices; **daily token number** (unique index prevents duplicate tokens under concurrency) | `orderController.js` |
| Status flow placed → preparing → ready (→ collected); student sees changes live, gets a "READY" alert | `MyOrders.jsx`, `socket.js` |
| Order history + **daily sales** and **most-ordered items** reports using MongoDB aggregation | `reportController.js`, `Reports.jsx` |
| **Unique twist – pick-up time slots** (11:00, 11:30 …). Students see how full each slot is (max 25), past/full slots are disabled, staff see how many orders are due per slot and can filter the board by slot | `config/slots.js`, `Menu.jsx`, `StaffOrders.jsx` |
| Admin: manage users and promote students to staff | `AdminUsers.jsx`, `userController.js` |

**Collections:** `User`, `MenuItem`, `Order`

## Run locally

Prerequisites: Node 18+ and MongoDB (local, Docker `docker run -d -p 27017:27017 mongo:7`, or a MongoDB Atlas URI).

```bash
# 1. backend
cd server
npm install
cp .env.example .env        # set MONGO_URI and the two JWT secrets
npm run seed                # demo users + menu (wipes existing data)
npm run dev                 # http://localhost:5000

# 2. frontend (new terminal)
cd client
npm install
npm run dev                 # http://localhost:5173  (proxies /api and /socket.io to :5000)
```

Demo accounts (from the seed):

| Role | Email | Password |
|---|---|---|
| Admin | admin@canteenq.com | admin123 |
| Staff | staff@canteenq.com | staff123 |
| Student | student@canteenq.com | student123 |

Tip: open the student and staff accounts in two different browsers (or a normal + incognito window) to watch the token status update live.

**Production:** `npm run build` then `npm start` from the repo root – Express serves `client/dist` too.

## Run live on GitHub Codespaces (one click)

[![Open in GitHub Codespaces](https://github.com/codespaces/badge.svg)](https://codespaces.new/ankityadav1302/canteenq?quickstart=1)

1. Click the button above (or **Code → Codespaces → Create codespace on main**).
2. Wait 2–4 minutes on the first start. MongoDB, the backend and the React app are set up automatically
   (`.devcontainer/`), and the demo accounts are created.
3. Open the **Ports** tab → port **5000 (CanteenQ)** → click the globe icon to open the app.
   To share the link with others: right-click port 5000 → **Port Visibility → Public**.

The link looks like `https://<codespace-name>-5000.app.github.dev` and works only while the Codespace is running.
Codespaces stop after 30 minutes idle; reopen it from https://github.com/codespaces and the app starts again
(same link, data kept). If the app isn't up, run `bash .devcontainer/start.sh` in the terminal.

## Deploy (free: MongoDB Atlas + Render)

The app deploys as **one Render web service**: Express serves the API, Socket.IO and the built React app from the same URL.
(Vercel/Netlify serverless functions can't hold Socket.IO connections, so use Render.)

1. **MongoDB Atlas** – create a free M0 cluster at https://cloud.mongodb.com → *Database Access*: add a user and password →
   *Network Access*: add `0.0.0.0/0` → *Connect → Drivers*: copy the URI and add the database name, e.g.
   `mongodb+srv://USER:PASS@cluster0.xxxxx.mongodb.net/canteenq?retryWrites=true&w=majority`
2. **Render** – https://dashboard.render.com → *New → Blueprint* → connect this GitHub repo. Render reads `render.yaml`,
   generates both JWT secrets and asks for `MONGO_URI`: paste the Atlas URI → *Apply*.
3. Wait for the build (~3–5 min). Your app is live at `https://canteenq-xxxx.onrender.com`.
   With `SEED_DEMO=true`, the demo accounts above are created automatically on the first start (only when the DB is empty).

No Atlas yet? Leave `MONGO_URI` empty: the server then starts an embedded MongoDB (`mongodb-memory-server`) with the demo data – fine for a demo, but data resets whenever the service restarts.

Free Render services sleep after 15 minutes idle; the first request afterwards takes ~50 seconds to wake up.

## API

All routes except register/login/refresh need `Authorization: Bearer <accessToken>`.

| Method | Route | Role | Description |
|---|---|---|---|
| POST | `/api/auth/register` | public | Create student account |
| POST | `/api/auth/login` | public | Returns `user`, `accessToken`, `refreshToken` |
| POST | `/api/auth/refresh` | public | `{ refreshToken }` → new token pair (rotation) |
| POST | `/api/auth/logout` | any | Revokes refresh token |
| GET | `/api/auth/me` | any | Current user |
| GET | `/api/menu` | any | Available items (`?all=true` for staff to include unavailable) |
| POST/PUT/DELETE | `/api/menu[/:id]` | staff, admin | Menu CRUD |
| GET | `/api/orders/slots` | any | Today's slots with order count / capacity / open |
| POST | `/api/orders` | student | `{ items:[{menuItem, qty}], pickupSlot, note }` |
| GET | `/api/orders/my` | any | Own order history |
| PATCH | `/api/orders/:id/cancel` | student | Cancel own order while still `placed` |
| GET | `/api/orders` | staff, admin | Today's orders (`?date=&status=active&slot=`) |
| PATCH | `/api/orders/:id/status` | staff, admin | `{ status }` – only valid next step allowed |
| GET | `/api/reports/summary` | staff, admin | Today's totals |
| GET | `/api/reports/daily-sales?days=7` | staff, admin | Revenue / orders per day (aggregation) |
| GET | `/api/reports/top-items?days=7&limit=5` | staff, admin | Most-ordered items (aggregation) |
| GET | `/api/reports/slots?date=` | staff, admin | Orders per pick-up slot by status (aggregation) |
| GET | `/api/users` · PATCH `/:id/role` · DELETE `/:id` | admin | User management |

### Socket.IO events

The socket authenticates with the access token (`io({ auth: { token } })`).

| Event | Sent to | When |
|---|---|---|
| `order:new` | staff room | Student places an order |
| `order:updated` | the order's student + staff room | Status change / cancel |
| `menu:updated` | everyone | Menu item added, edited, deleted |

## Project structure

```
canteenq/
├── server/src
│   ├── config/      db.js, slots.js (pick-up slots + capacity)
│   ├── models/      User.js, MenuItem.js, Order.js
│   ├── middleware/  auth.js (JWT + RBAC), error.js
│   ├── controllers/ auth, menu, order, report, user
│   ├── routes/
│   ├── utils/       tokens.js, AppError.js, date.js
│   ├── socket.js    Socket.IO setup + emit helpers
│   ├── app.js       Express app
│   ├── index.js     entry point
│   └── seed.js
└── client/src
    ├── api.js                 Fetch wrapper with auto-refresh
    ├── context/               AuthContext, SocketContext
    ├── components/            Navbar, ProtectedRoute, StatusBadge
    └── pages/                 Login, Register, Menu, MyOrders,
                               StaffOrders, StaffMenu, Reports, AdminUsers
```
