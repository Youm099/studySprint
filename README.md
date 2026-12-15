# StudySprint
Ever wanted to study with your friends, or just have a study group to motivate you? Welcome to StudySprint! Students join a room such as "OS midterm review", work on their own tasks and keep each other company, without chat.

**Live app:** https://studysprint-1-1f1m.onrender.com
The deployed version uses TiDB Cloud (MySQL-compatible). The free server may take a minute to wake up.

## Features

- Register, log in and log out
- Create and join study rooms with a seat limit
- See who is in the room as planets in orbit, and tap one to see their tasks
- Add and complete personal study tasks
- Personal 50/10 Pomodoro timer with a chime
- Room owners can remove members

## Room rules

- You are "in" a room while online. After 60 seconds without a heartbeat you no longer count.
- A removed student cannot rejoin that room.
- If the owner goes offline, ownership passes to the longest-present member.
- Empty rooms are deleted after a short grace period, along with their tasks.

## Tech stack

| Layer | Tools |
|---|---|
| Frontend | React, Vite, React Router, Fetch API, CSS |
| Backend | Node.js, Express |
| Database | MySQL, Prisma ORM |
| Authentication | JWT in an HTTP-only cookie, bcrypt |

Live updates use polling (no WebSockets): a heartbeat every 20 seconds and a refresh every 10 seconds.

## Project structure

```
client/src/         pages, components, hooks, API helper
server/server.js    Express setup
server/lib/         Prisma client
server/src/         routes, middleware, room cleanup
server/prisma/      schema and migrations
```

## Run locally

You need Node.js 22.18 or newer and a MySQL server with a database named `studysprint`.

Create `server/.env`:

```
DATABASE_URL="mysql://USER:PASSWORD@localhost:3306/studysprint"
DB_USER=USER
DB_PASSWORD=PASSWORD
JWT_SECRET=a_long_random_string
```

Optional for a hosted database: `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_SSL=true`.

Start the backend:

```bash
cd server
npm install
npx prisma migrate deploy
npx prisma generate
node server.js
```

Start the frontend in a second terminal:

```bash
cd client
npm install
npm run dev
```

Open http://localhost:5173. Vite forwards `/api` requests to port 5000.

## API

All routes except register, login and logout require a logged-in user.

| Method and path | Purpose |
|---|---|
| POST /api/auth/register | Create an account |
| POST /api/auth/login | Log in |
| POST /api/auth/logout | Log out |
| GET /api/auth/me | Current user |
| GET /api/rooms | List rooms |
| POST /api/rooms | Create a room |
| GET /api/rooms/:id | Members and their tasks (members only) |
| POST /api/rooms/:id/join | Join |
| POST /api/rooms/:id/heartbeat | Stay present |
| POST /api/rooms/:id/leave | Leave |
| DELETE /api/rooms/:id/members/:userId | Remove a member (owner only) |
| POST /api/rooms/:id/tasks | Add a task |
| PATCH /api/tasks/:id | Complete your own task |

## Security

- Passwords are hashed with bcrypt.
- The login token is in an HTTP-only, SameSite cookie that page scripts cannot read.
- The server validates input and checks permissions on every room and task action.

## Possible improvements

- Limit repeated login attempts
- Instant updates with WebSockets