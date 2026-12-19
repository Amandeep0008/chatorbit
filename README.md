# ChatOrbit

A real-time chat app built with the MERN stack and Socket.io. Users sign up, join chat groups, and talk live. Messages are saved, so history is there when you come back.

[Open ChatOrbit](https://orbit-chat-project.vercel.app/) or [try the demo](https://orbit-chat-project.vercel.app/demo).

Choose **Try the demo** for three local sample conversations. Send a message, switch rooms and come back. The preview uses sample data in memory and makes no network requests to the chat server. Exit or refresh to reset it. Sign in to chat with real people.

Run `npm ci`, `npm test` and `npm run build` in `client` to check the demo and the merge of message history with incoming messages. The preview works without a backend.

**Backend API:** https://chatorbit-5qmz.onrender.com/health

> The backend runs on a free Render plan, so the first request after a quiet period can take up to a minute while the server wakes up. A refresh fixes it.

![ChatOrbit chat screen](docs/screenshots/chat.png)

## Features

- **Secure accounts:** register and log in with JWT authentication. Passwords are hashed with bcrypt.
- **Real-time messaging:** messages reach everyone in a group instantly using WebSockets (Socket.io).
- **Chat groups:** General, JavaScript and Random. Each group has its own separate conversation.
- **Message history:** every message is stored in MongoDB, and the last 50 load when you join a group.
- **Online users:** see who is online in the current group, updated live.
- **Typing indicator:** shows an animated "typing" message while someone writes.
- **Protected routes and sockets:** the chat page and the socket connection both require a valid token.
- **Responsive design:** works on desktop and mobile, with message grouping, avatars and timestamps.

## Screenshots

| Login | Chat |
|---|---|
| ![Login](docs/screenshots/login.png) | ![Chat](docs/screenshots/chat.png) |

| Typing indicator | Mobile |
|---|---|
| ![Typing](docs/screenshots/typing.png) | ![Mobile](docs/screenshots/mobile.png) |

## Tech stack

| Layer | Technologies |
|---|---|
| Frontend | React (Vite), React Router, Axios, socket.io-client, CSS |
| Backend | Node.js, Express, Socket.io |
| Database | MongoDB Atlas with Mongoose |
| Auth | JSON Web Tokens (JWT), bcryptjs |
| Hosting | Vercel (frontend), Render (backend), MongoDB Atlas (database) |

## How it works

1. A user registers or logs in through the REST API and receives a JWT.
2. The React app stores the token and opens a Socket.io connection, sending the token in the handshake.
3. The server checks the token before it allows the socket to connect.
4. When a user joins a group, the server adds them to a Socket.io room and sends the saved message history.
5. When a user sends a message, the server saves it in MongoDB and broadcasts it to everyone in that room.

```
React (Vercel)  <--HTTP + WebSocket-->  Express + Socket.io (Render)  <-->  MongoDB Atlas
```

## Project structure

```
chatorbit/
├── client/                  React app (Vite)
│   ├── src/
│   │   ├── pages/
│   │   │   ├── Login.jsx    Login and register screen
│   │   │   └── Chat.jsx     Chat screen and socket logic
│   │   ├── api.js           Axios setup (adds the token to requests)
│   │   ├── App.jsx          Routes and protected route
│   │   └── main.jsx
│   └── vercel.json          Rewrites so page refreshes work
└── server/                  Express + Socket.io API
    ├── index.js             Server, socket events, DB connection
    ├── models/
    │   ├── User.js
    │   └── Message.js
    ├── routes/auth.js       Register, login, and a protected route
    └── middleware/auth.js   JWT check for protected routes
```

## API endpoints

| Method | Endpoint | Description | Auth |
|---|---|---|---|
| POST | `/api/auth/register` | Create an account and get a token | No |
| POST | `/api/auth/login` | Log in and get a token | No |
| GET | `/api/auth/me` | Return the logged-in user | Yes |
| GET | `/health` | Check that the server is running | No |

## Socket events

**Client to server**

| Event | Data | What it does |
|---|---|---|
| `join_room` | room name | Join a group and receive its history |
| `send_message` | `{ text }` | Save and broadcast a message |
| `typing` | none | Tell the room this user is typing |
| `stop_typing` | none | Tell the room this user stopped |

**Server to client**

| Event | Data | What it does |
|---|---|---|
| `room_history` | array of messages, room name | Up to 50 saved messages for the current visit |
| `receive_message` | message | A new message in the room |
| `online_users` | array of names | Who is online in the room |
| `system_message` | text | Notices such as "someone joined" |
| `user_typing` / `user_stop_typing` | username | Show or hide the typing indicator |

## Run it locally

You need Node.js and a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster.

**1. Clone the repository**

```bash
git clone https://github.com/Amandeep0008/chatorbit.git
cd chatorbit
```

**2. Set up the server**

```bash
cd server
npm install
```

Create `server/.env`:

```
PORT=5000
MONGO_URI=your-mongodb-atlas-connection-string
JWT_SECRET=any-long-random-text
```

Start it:

```bash
npm run dev
```

**3. Set up the client** (in a second terminal)

```bash
cd client
npm install
```

Create `client/.env`:

```
VITE_API_URL=http://localhost:5000
```

Start it:

```bash
npm run dev
```

Open the link shown in the terminal (usually `http://localhost:5173`). To test chat, log in as one user in a normal window and as a second user in an incognito window.

## Environment variables

| Where | Variable | Purpose |
|---|---|---|
| server | `PORT` | Port for the server (Render sets this itself) |
| server | `MONGO_URI` | MongoDB Atlas connection string |
| server | `JWT_SECRET` | Secret used to sign tokens |
| client | `VITE_API_URL` | Backend address, with no trailing slash |

## Deployment

- **Backend (Render):** root directory `server`, build command `npm install`, start command `node index.js`, with `MONGO_URI` and `JWT_SECRET` set in the environment tab.
- **Frontend (Vercel):** root directory `client`, with `VITE_API_URL` set to the Render URL.
- **Database:** MongoDB Atlas, with network access allowed for the Render server.

## What I learned

- How WebSockets differ from REST: one open connection lets the server push data to clients, so users never need to refresh.
- Using Socket.io rooms to separate conversations, and `io.to(room)` versus `socket.to(room)` for broadcasting.
- Protecting a socket connection with JWT in the handshake, the same way REST routes are protected.
- Managing socket listeners in React `useEffect` and cleaning them up on unmount.
- Fixing production-only problems: file names are case-sensitive on Linux (Render) but not on Windows, and free hosting sleeps when idle.

## Future improvements

- Message reactions
- Unread message counts
- Private one-to-one chats
- Users creating their own groups
- Restricting CORS to the frontend domain and adding rate limiting
- End-to-end tests with two signed-in users

## Author

**Amandeep Singh**
GitHub: [@Amandeep0008](https://github.com/Amandeep0008)
Portfolio: [amandeep-singh-portfolio7.vercel.app](https://amandeep-singh-portfolio7.vercel.app/)