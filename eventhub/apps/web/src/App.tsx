import { Link, Navigate, Route, Routes, useNavigate } from "react-router-dom";
import { useAuth } from "./features/auth/auth-context";
import { LoginPage } from "./features/auth/LoginPage";
import { EventList } from "./features/catalog/EventList";

export function App() {
  const { user, loading, setUser, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <main className="page">
      <header className="page__header">
        <h1>EventHub</h1>
        <p className="page__subtitle">Квитки на події</p>
        <nav>
          <Link to="/">Каталог</Link>{" "}
          {user ? (
            <>
              <Link to="/me">{user.email}</Link> <button onClick={() => void logout()}>Вийти</button>
            </>
          ) : (
            <Link to="/login">Увійти</Link>
          )}
        </nav>
      </header>

      <Routes>
        <Route path="/" element={<EventList />} />
        <Route
          path="/login"
          element={
            <LoginPage
              onSuccess={(u) => {
                setUser(u);
                void navigate("/me");
              }}
            />
          }
        />
        <Route
          path="/me"
          element={
            loading ? <p>Завантаження…</p> : user ? <p>Ви увійшли як {user.email} ({user.role})</p> : <Navigate to="/login" replace />
          }
        />
      </Routes>
    </main>
  );
}
