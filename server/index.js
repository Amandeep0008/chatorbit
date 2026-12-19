const express = require("express");
const http = require("http");
const cors = require("cors");
const mongoose = require("mongoose");
const jwt = require("jsonwebtoken");
const { Server } = require("socket.io");
require("dotenv").config();

const Message = require("./models/Message");

const app = express();
app.use(cors());
app.use(express.json());

app.use("/api/auth", require("./routes/auth"));
app.get("/health", (req, res) => res.send("ok"));

// Socket.io sits on top of a normal HTTP server
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });

// Who is online in each room: { roomName: { socketId: username } }
const onlineUsers = {};

function emitOnline(room) {
  const names = [...new Set(Object.values(onlineUsers[room] || {}))];
  io.to(room).emit("online_users", names);
}

function leaveCurrentRoom(socket) {
  const room = socket.data.room;
  if (!room) return;
  socket.to(room).emit("user_stop_typing", socket.user.username);
  socket.leave(room);
  if (onlineUsers[room]) {
    delete onlineUsers[room][socket.id];
    emitOnline(room);
  }
  socket.data.room = null;
}

// Only logged-in users (valid JWT) can connect
io.use((socket, next) => {
  try {
    socket.user = jwt.verify(
      socket.handshake.auth.token,
      process.env.JWT_SECRET,
    );
    next();
  } catch {
    next(new Error("Not authorized"));
  }
});

io.on("connection", (socket) => {
  const username = socket.user.username;

  socket.on("join_room", async (room) => {
    if (!room || typeof room !== "string") return;
    try {
      leaveCurrentRoom(socket);
      socket.join(room);
      socket.data.room = room;
      const visit = Symbol();
      socket.data.visit = visit;

      onlineUsers[room] = onlineUsers[room] || {};
      onlineUsers[room][socket.id] = username;

      // Send the last 50 saved messages to the person who joined
      const history = await Message.find({ room })
        .sort({ createdAt: -1 })
        .limit(50);
      // A slow query from an earlier visit must not overwrite the current room.
      if (!socket.connected || socket.data.visit !== visit) return;
      socket.emit("room_history", history.reverse(), room);

      emitOnline(room);
      socket.to(room).emit("system_message", `${username} joined`);
    } catch (err) {
      console.log("join_room error:", err.message);
    }
  });

  socket.on("send_message", async ({ text }) => {
    const room = socket.data.room;
    const clean = typeof text === "string" ? text.trim().slice(0, 500) : "";
    if (!room || !clean) return;
    try {
      const msg = await Message.create({
        room,
        sender: username,
        senderId: socket.user.id,
        text: clean,
      });
      io.to(room).emit("receive_message", msg);
    } catch (err) {
      console.log("send_message error:", err.message);
    }
  });

  socket.on("typing", () => {
    const room = socket.data.room;
    if (room) socket.to(room).emit("user_typing", username);
  });

  socket.on("stop_typing", () => {
    const room = socket.data.room;
    if (room) socket.to(room).emit("user_stop_typing", username);
  });

  socket.on("disconnect", () => leaveCurrentRoom(socket));
});

const PORT = process.env.PORT || 5000;

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log("MongoDB connected");
    server.listen(PORT, () => console.log("Server running on port " + PORT));
  })
  .catch((err) => console.log("DB error:", err.message));
