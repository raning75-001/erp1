import { useState, type FormEvent } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { errorMessage } from "../api";
import { useAuth } from "../auth/AuthContext";

export default function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  if (user) return <Navigate to="/items" replace />;

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); // form 기본 동작(페이지 새로고침) 막기
    setError("");
    setLoading(true);
    try {
      await login(username, password);
      navigate("/items", { replace: true });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-wrap">
      <form className="card login-card" onSubmit={handleSubmit}>
        <h1>학습용 ERP</h1>
        <label>
          아이디
          <input value={username} onChange={(e) => setUsername(e.target.value)} autoFocus required />
        </label>
        <label>
          비밀번호
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </label>
        {error && <p className="error">{error}</p>}
        <button className="btn primary" disabled={loading}>
          {loading ? "로그인 중..." : "로그인"}
        </button>
        <p className="muted small">테스트 계정: admin / admin1234</p>
      </form>
    </div>
  );
}
