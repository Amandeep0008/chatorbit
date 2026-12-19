import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { createPreview, guest, mergeHistory } from "../conversation.js";
import { serverUrl } from "../api.js";
import { io } from "socket.io-client";

const ROOMS = [
  {
    id: "general",
    label: "General",
    desc: "Everyone is welcome here",
    color: "#0f766e",
    icon: "users",
  },
  {
    id: "javascript",
    label: "JavaScript",
    desc: "Talk code and questions",
    color: "#d97706",
    icon: "code",
  },
  {
    id: "random",
    label: "Random",
    desc: "Anything else goes",
    color: "#7c3aed",
    icon: "spark",
  },
];

const ICONS = {
  users: (
    <>
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </>
  ),
  code: (
    <>
      <polyline points="16 18 22 12 16 6" />
      <polyline points="8 6 2 12 8 18" />
    </>
  ),
  spark: (
    <>
      <path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z" />
      <path d="M19 17l.7 1.8 1.8.7-1.8.7L19 22l-.7-1.8-1.8-.7 1.8-.7z" />
    </>
  ),
};

function RoomTile({ room, size = 32 }) {
  return (
    <span
      className="tile"
      style={{ background: room.color, width: size, height: size }}
    >
      <svg
        width={size * 0.55}
        height={size * 0.55}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {ICONS[room.icon]}
      </svg>
    </span>
  );
}

const COLORS = [
  "#0f766e",
  "#b45309",
  "#7c3aed",
  "#be123c",
  "#1d4ed8",
  "#4d7c0f",
];
const colorFor = (name = "") =>
  COLORS[
    [...name].reduce((sum, c) => sum + c.charCodeAt(0), 0) % COLORS.length
  ];

function Avatar({ name = "?", size = 32 }) {
  return (
    <span
      className="avatar"
      style={{
        background: colorFor(name),
        width: size,
        height: size,
        fontSize: size * 0.42,
      }}
    >
      {name.charAt(0).toUpperCase()}
    </span>
  );
}

export default function Chat({ demo = false }) {
  const navigate = useNavigate();
  const [preview] = useState(() => demo ? createPreview() : null);
  const user = demo ? guest : JSON.parse(localStorage.getItem("user") || "{}");

  const [room, setRoom] = useState("general");
  const [messages, setMessages] = useState(() => preview?.read("general").messages ?? []);
  const [online, setOnline] = useState(() => preview?.read("general").people ?? []);
  const [typingUsers, setTypingUsers] = useState([]);
  const [text, setText] = useState("");

  const socketRef = useRef(null);
  const roomRef = useRef("general");
  const bottomRef = useRef(null);
  const typingTimer = useRef(null);

  function logout() {
    if (demo) return navigate("/login", { replace: true });
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  }

  // Runs when the user clicks a room in the sidebar
  const changeRoom = (id) => {
    if (id === room) return;
    clearTimeout(typingTimer.current);
    if (socketRef.current?.connected) socketRef.current.emit("stop_typing");
    setText("");
    roomRef.current = id;
    setRoom(id);
    setMessages(preview?.read(id).messages ?? []);
    setOnline(preview?.read(id).people ?? []);
    setTypingUsers([]);
    if (socketRef.current?.connected) {
      socketRef.current.emit("join_room", id);
    }
  };

  // 1. Connect to the server once, when this page opens
  useEffect(() => {
    if (demo) return;
    const socket = io(serverUrl, {
      auth: { token: localStorage.getItem("token") },
    });
    socketRef.current = socket;

    // Whenever we connect (or reconnect), join the current room
    socket.on("connect", () => {
      setMessages([]);
      setTypingUsers([]);
      socket.emit("join_room", roomRef.current);
    });

    // Events coming FROM the server
    socket.on("room_history", (history, sourceRoom) => {
      const origin = sourceRoom ?? history[0]?.room;
      if (origin && origin !== roomRef.current) return;
      setMessages(prev => mergeHistory(history, prev));
    });
    socket.on("receive_message", msg => {
      if (msg.room !== roomRef.current) return;
      setMessages(prev => prev.some(item => item._id === msg._id) ? prev : [...prev, msg]);
    });
    socket.on("system_message", (txt) =>
      setMessages((prev) => [
        ...prev,
        { _id: Date.now() + Math.random(), system: true, text: txt },
      ]),
    );
    socket.on("online_users", (names) => setOnline(names));
    socket.on("user_typing", (name) =>
      setTypingUsers((prev) => (prev.includes(name) ? prev : [...prev, name])),
    );
    socket.on("user_stop_typing", (name) =>
      setTypingUsers((prev) => prev.filter((n) => n !== name)),
    );
    socket.on("connect_error", (err) => {
      if (err.message === "Not authorized") {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        navigate("/login", { replace: true });
      }
    });

    // Cleanup: disconnect when leaving this page
    return () => {
      clearTimeout(typingTimer.current);
      socket.removeAllListeners();
      socket.disconnect();
      socketRef.current = null;
    };
  }, [demo, navigate]);

  // 2. Scroll down when a new message arrives
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = (e) => {
    e.preventDefault();
    const clean = text.trim();
    if (!clean) return;
    if (preview) {
      preview.send(room, clean);
      setMessages(preview.read(room).messages);
      setText("");
      return;
    }
    clearTimeout(typingTimer.current);
    socketRef.current.emit("send_message", { text: clean });
    socketRef.current.emit("stop_typing");
    setText("");
  };

  const handleTyping = (e) => {
    setText(e.target.value);
    if (demo || !socketRef.current?.connected) return;
    socketRef.current.emit("typing");
    clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(() => {
      socketRef.current.emit("stop_typing");
    }, 1000);
  };

  const formatTime = (date) =>
    new Date(date).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });

  const current = ROOMS.find((r) => r.id === room);

  return (
    <div className="chat">
      <aside className="sidebar">
        <div className="side-brand">
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
          </svg>
          ChatOrbit
        </div>

        <p className="side-title">Chat groups</p>
        <div className="rooms">
          {ROOMS.map((r) => (
            <button
              key={r.id}
              className={r.id === room ? "room active" : "room"}
              aria-pressed={r.id === room}
              onClick={() => changeRoom(r.id)}
            >
              <RoomTile room={r} size={34} />
              <span className="room-text">
                <span className="room-label">{r.label}</span>
                <span className="room-desc">{r.desc}</span>
              </span>
            </button>
          ))}
        </div>

        <div className="side-online">
          <p className="side-title">{demo ? "Sample members" : "Online now"} ({online.length})</p>
          <div className="online-list">
            {online.map((name) => (
              <div className="online-user" key={name}>
                <Avatar name={name} size={26} />
                <span>{name}</span>
                <i className="dot" />
              </div>
            ))}
          </div>
        </div>

        <div className="me">
          <Avatar name={user.username} size={34} />
          <span className="me-name">{user.username}</span>
          <button
            className="icon-btn"
            onClick={logout}
            title={demo ? "Leave preview" : "Logout"}
            aria-label={demo ? "Leave preview" : "Logout"}
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <path d="m16 17 5-5-5-5" />
              <path d="M21 12H9" />
            </svg>
          </button>
        </div>
      </aside>

      <main className="chat-main">
        {demo && (
          <div className="demo-notice">
            <span><strong>Demo</strong> · Sample conversations. Your messages stay in this tab until refresh.</span>
            <button onClick={logout}>Exit demo</button>
          </div>
        )}
        <header className="chat-header">
          <div className="header-left">
            <RoomTile room={current} size={40} />
            <div>
              <h2>{current.label}</h2>
              <p>{current.desc}</p>
            </div>
          </div>
          <span className="pill">{online.length} {demo ? "members" : "online"}</span>
        </header>

        <div className="messages">
          {messages.length === 0 && (
            <div className="empty">
              <RoomTile room={current} size={56} />
              <strong>Welcome to {current.label}</strong>
              No messages yet. Say hello to start the conversation.
            </div>
          )}

          {messages.map((m, i) => {
            if (m.system) {
              return (
                <p key={m._id} className="system">
                  {m.text}
                </p>
              );
            }
            const mine = m.senderId === user.id;
            const prev = messages[i - 1];
            const showHead =
              !prev || prev.system || prev.senderId !== m.senderId;

            return (
              <div
                key={m._id}
                className={`row ${mine ? "mine" : ""} ${showHead ? "head" : ""}`}
              >
                {!mine &&
                  (showHead ? (
                    <Avatar name={m.sender} />
                  ) : (
                    <span className="avatar-spacer" />
                  ))}
                <div className="bubble">
                  {!mine && showHead && (
                    <span
                      className="msg-name"
                      style={{ color: colorFor(m.sender) }}
                    >
                      {m.sender}
                    </span>
                  )}
                  <p>{m.text}</p>
                  <span className="msg-time">{formatTime(m.createdAt)}</span>
                </div>
              </div>
            );
          })}
          <div ref={bottomRef} />
        </div>

        <div className="typing-wrap">
          {typingUsers.length > 0 && (
            <div className="typing">
              <span className="dots">
                <i />
                <i />
                <i />
              </span>
              {typingUsers.join(", ")} typing
            </div>
          )}
        </div>

        <form className="composer" onSubmit={sendMessage}>
          <input
            maxLength={500}
            aria-label="Message"
            placeholder={`Message ${current.label}`}
            value={text}
            onChange={handleTyping}
            autoFocus
          />
          <button
            className="send"
            type="submit"
            disabled={!text.trim()}
            aria-label="Send"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M22 2 11 13" />
              <path d="M22 2 15 22l-4-9-9-4 20-7z" />
            </svg>
          </button>
        </form>
      </main>
    </div>
  );
}
