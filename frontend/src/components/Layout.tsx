import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";

// 로그인 후 공통 화면 틀: 상단바 + 왼쪽 메뉴 + 본문(Outlet)
export default function Layout() {
  const { user, logout } = useAuth();

  return (
    <div className="layout">
      <header className="topbar">
        <strong>학습용 ERP</strong>
        <div>
          {/* RequireAuth 안이라 user가 항상 있지만, 타입상 null일 수 있어서 ?. 로 접근 */}
          <span className="muted">
            {user?.name} ({user?.username})
          </span>
          <button className="btn" onClick={logout}>
            로그아웃
          </button>
        </div>
      </header>
      <nav className="sidebar">
        <NavLink to="/items">재고 관리</NavLink>
        <NavLink to="/stock-moves">입출고 이력</NavLink>
      </nav>
      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}
