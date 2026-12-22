import { Link, Navigate, Route, Routes, useNavigate } from "react-router-dom";
import { useAuth } from "./features/auth/auth-context";
import { RequireAuth } from "./features/auth/RequireAuth";
import { EventPage } from "./features/orders/EventPage";
import { MyOrdersPage } from "./features/orders/MyOrdersPage";
import { OrderPage } from "./features/orders/OrderPage";
import { LoginPage } from "./features/auth/LoginPage";
import { RequireRole } from "./features/auth/RequireRole";
import { EventList } from "./features/catalog/EventList";
import { EventEdit } from "./features/organizer/EventEdit";
import { OrganizerList } from "./features/organizer/OrganizerList";

export function App() {
  const { user, loading, setUser, logout } = useAuth();
  const navigate = useNavigate();
  const isOrganizer = user?.role === "ORGANIZER" || user?.role === "ADMIN";

  return (
    <main className="page">
      <header className="page__header">
        <h1>EventHub</h1>
        <p className="page__subtitle">Квитки на події</p>
        <nav>
          <Link to="/">Каталог</Link> {user && <Link to="/orders">Мої замовлення</Link>}{" "}
          {isOrganizer && <Link to="/organizer">Кабінет організатора</Link>}{" "}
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
        <Route path="/events/:eventId" element={<EventPage />} />
        <Route path="/orders" element={<RequireAuth><MyOrdersPage /></RequireAuth>} />
        <Route path="/orders/:orderId" element={<RequireAuth><OrderPage /></RequireAuth>} />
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
        <Route
          path="/organizer"
          element={
            <RequireRole roles={["ORGANIZER", "ADMIN"]}>
              <OrganizerList />
            </RequireRole>
          }
        />
        <Route
          path="/organizer/events/:id"
          element={
            <RequireRole roles={["ORGANIZER", "ADMIN"]}>
              <EventEdit />
            </RequireRole>
          }
        />
      </Routes>
    </main>
  );
}
