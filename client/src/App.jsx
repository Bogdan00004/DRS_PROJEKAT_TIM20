import { Navigate, Route, Routes } from "react-router-dom";
import Cursor from "./components/Cursor";
import Footer from "./components/Footer";
import Navbar from "./components/Navbar";
import PageTransition from "./components/PageTransition";
import Ripple from "./components/Ripple";
import ProtectedRoute from "./components/ProtectedRoute";
import GuestRoute from "./components/GuestRoute";

import Login from "./pages/Login";
import Register from "./pages/Register";
import Profile from "./pages/Profile";
import AdminUsers from "./pages/AdminUsers";
import AdminRequests from "./pages/AdminRequests";
import TrailsList from "./pages/TrailsList";
import TrailDetails from "./pages/TrailDetails";
import TrailForm from "./pages/TrailForm";
import AuthorProfile from "./pages/AuthorProfile";
import Notifications from "./pages/Notifications";
import Popular from "./pages/Popular";
import AdminReports from "./pages/AdminReports";
import Sources from "./pages/Sources";
import NotFound from "./pages/NotFound";

export default function App() {
  return (
    <>
      <Navbar />
      <PageTransition>
        {(lokacija) => (
          <>
            <main className="container">
              <Routes location={lokacija}>
                <Route path="/" element={<Navigate to="/trails" replace />} />

                {/* Aleksandar */}
                <Route path="/login" element={<GuestRoute><Login /></GuestRoute>} />
                <Route path="/register" element={<GuestRoute><Register /></GuestRoute>} />
                <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
                <Route path="/admin/users" element={<ProtectedRoute roles={["ADMIN"]}><AdminUsers /></ProtectedRoute>} />
                <Route path="/admin/requests" element={<ProtectedRoute roles={["ADMIN"]}><AdminRequests /></ProtectedRoute>} />

                {/* Nikola */}
                <Route path="/trails" element={<TrailsList />} />
                <Route path="/trails/new" element={<ProtectedRoute roles={["AUTOR"]}><TrailForm /></ProtectedRoute>} />
                <Route path="/trails/:id" element={<TrailDetails />} />
                <Route path="/trails/:id/edit" element={<ProtectedRoute roles={["AUTOR"]}><TrailForm /></ProtectedRoute>} />
                <Route path="/authors/:id" element={<AuthorProfile />} />

                {/* Mladen */}
                <Route path="/popular" element={<Popular />} />
                <Route path="/admin/reports" element={<ProtectedRoute roles={["ADMIN"]}><AdminReports /></ProtectedRoute>} />

                {/* Bogdan */}
                <Route path="/notifications" element={<ProtectedRoute><Notifications /></ProtectedRoute>} />

                <Route path="/izvori" element={<Sources />} />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </main>
            {!["/login", "/register"].includes(lokacija.pathname) && (
              <Footer strana={lokacija.pathname} />
            )}
          </>
        )}
      </PageTransition>
      <Cursor />
      <Ripple />
    </>
  );
}
