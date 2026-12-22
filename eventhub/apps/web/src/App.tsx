import { Route, Routes } from "react-router-dom";
import { EventList } from "./features/catalog/EventList";
import { EventPage } from "./features/catalog/EventPage";
import { Filters } from "./features/catalog/Filters";

export function App() {
  return (
    <main className="page">
      <header className="page__header">
        <h1>EventHub</h1>
        <p className="page__subtitle">Квитки на події</p>
      </header>

      <Routes>
        <Route
          path="/"
          element={
            <>
              <Filters />
              <EventList />
            </>
          }
        />
        <Route path="/events/:eventId" element={<EventPage />} />
        <Route path="*" element={<p role="alert">Сторінку не знайдено</p>} />
      </Routes>
    </main>
  );
}
