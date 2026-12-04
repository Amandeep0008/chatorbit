const { io } = require("socket.io-client");

const socket = io("http://localhost:5000", {
  auth: { token: process.argv[2] },
});

socket.on("connect", () => {
  console.log("connected");
  socket.emit("join_room", "general");
  setTimeout(
    () => socket.emit("send_message", { text: "Hello from test" }),
    1000,
  );
});
socket.on("room_history", (m) => console.log("history:", m.length, "messages"));
socket.on("receive_message", (m) =>
  console.log("new message:", m.sender + ":", m.text),
);
socket.on("online_users", (u) => console.log("online:", u));
socket.on("connect_error", (e) => console.log("error:", e.message));
