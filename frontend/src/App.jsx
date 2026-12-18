import { Routes, Route, Navigate } from "react-router-dom";

// Public pages
import Home from "./pages/Home";
import Login from "./pages/Login";
import StudentPortal from "./pages/student/StudentPortal";

// Authentication and layout
import ProtectedRoute from "./components/ProtectedRoute";
import DashboardLayout from "./layouts/DashboardLayout";

// Teacher dashboard
import Dashboard from "./pages/teacher/Dashboard";

// Student management
import Students from "./pages/teacher/Students";
import RegisterStudent from "./pages/teacher/RegisterStudent";
import EditStudent from "./pages/teacher/EditStudent";

// Attendance management
import Attendance from "./pages/teacher/Attendance";
import Sessions from "./pages/teacher/Sessions";
import LiveAttendance from "./pages/teacher/LiveAttendance";
import AttendanceReview from "./pages/teacher/AttendanceReview";
import AttendanceHistory from "./pages/teacher/AttendanceHistory";

// Reports
import Reports from "./pages/teacher/Reports";


import RegisterTeacher from "./pages/RegisterTeacher";


export default function App() {
  return (
    <Routes>

      {/* Public Routes */}

      <Route path="/" element={<Home />} />

      <Route path="/login" element={<Login />} />

      <Route
        path="/register-teacher"
        element={<RegisterTeacher />}
      />

      <Route path="/student" element={<StudentPortal />} />


      {/* Protected Teacher Routes */}

      <Route element={<ProtectedRoute />}>

        <Route element={<DashboardLayout />}>

          {/* Dashboard */}

          <Route
            path="/dashboard"
            element={<Dashboard />}
          />


          {/* Student Management */}

          <Route
            path="/students"
            element={<Students />}
          />

          <Route
            path="/students/register"
            element={<RegisterStudent />}
          />

          <Route
            path="/students/:id/edit"
            element={<EditStudent />}
          />

          <Route
            path="/students/:id/face"
            element={<RegisterStudent />}
          />


          {/* Attendance Management */}

          <Route
            path="/attendance"
            element={<Attendance />}
          />

          <Route
            path="/attendance/:dateId/sessions"
            element={<Sessions />}
          />

          <Route
            path="/attendance/live/:sessionId"
            element={<LiveAttendance />}
          />

          <Route
            path="/attendance/review/:sessionId"
            element={<AttendanceReview />}
          />

          <Route
            path="/history"
            element={<AttendanceHistory />}
          />


          {/* Reports */}

          <Route
            path="/reports"
            element={<Reports />}
          />

        </Route>

      </Route>


      {/* Fallback Route */}

      <Route
        path="*"
        element={<Navigate to="/" replace />}
      />

    </Routes>
  );
}