import type { ReactNode } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./auth/AuthContext";
import Layout from "./components/Layout";
import LoginPage from "./pages/LoginPage";
import ItemsPage from "./pages/ItemsPage";
import StockMovesPage from "./pages/StockMovesPage";

// 로그인하지 않았으면 /login으로 보내는 "문지기" 컴포넌트
function RequireAuth({ children }: { children: ReactNode }) {
  const { user, checking } = useAuth();
  if (checking) return <div className="center">확인 중...</div>;
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        element={
          <RequireAuth>
            <Layout />
          </RequireAuth>
        }
      >
        <Route path="/items" element={<ItemsPage />} />
        <Route path="/stock-moves" element={<StockMovesPage />} />
        {/* 메뉴를 늘릴 때 여기에 Route를 추가하면 된다. 예: 거래처, 주문 ... */}
      </Route>
      <Route path="*" element={<Navigate to="/items" replace />} />
    </Routes>
  );
}
