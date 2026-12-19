import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api.js";

export default function Login() {
  const [mode, setMode] = useState("login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const { data } = await api.post(`/auth/${mode}`, { username, password });
      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));
      navigate("/chat");
    } catch (err) {
      setError(err.response?.data?.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  const isLogin = mode === "login";

  return (
    <div className="auth">
      <section className="auth-brand">
        <div className="auth-logo">
          <svg
            width="28"
            height="28"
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
        <h1>Talk in real time, with anyone.</h1>
        <p>
          Join a room, send a message, and everyone in it sees it instantly.
        </p>
        <ul className="auth-points">
          <li>Join rooms and chat live</li>
          <li>See who is online</li>
          <li>Your messages are saved</li>
        </ul>
      </section>

      <section className="auth-form-wrap">
        <form className="auth-card" onSubmit={handleSubmit}>
          <h2>{isLogin ? "Welcome back" : "Create your account"}</h2>
          <p className="auth-sub">
            {isLogin
              ? "Log in to join the conversation."
              : "Pick a username and a password."}
          </p>

          <label className="field">
            Username
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
              required
            />
          </label>

          <label className="field">
            Password
            <input
              type="password"
              value={password}
              required
              minLength={isLogin ? undefined : 6}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={isLogin ? "current-password" : "new-password"}
            />
          </label>

          {error && <p role="alert" className="error">{error}</p>}

          <button className="btn-primary" type="submit" disabled={loading}>
            {loading ? "Please wait..." : isLogin ? "Log in" : "Register"}
          </button>

          <button
            type="button"
            className="link-btn" disabled={loading}
            onClick={() => {
              setMode(isLogin ? "register" : "login");
              setError("");
            }}
          >
            {isLogin ? "No account? Register" : "Have an account? Log in"}
          </button>
          <button className="demo-btn" type="button" disabled={loading} onClick={() => navigate("/demo")}>
            Try the demo
          </button>
          <small>Explore three sample rooms without an account.</small>
        </form>
      </section>
    </div>
  );
}
