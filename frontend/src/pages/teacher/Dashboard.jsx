import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import {
  Users,
  BookOpen,
  CalendarDays,
  CircleCheck,
  UserPlus,
  ArrowRight,
  ScanFace,
  ChartColumn,
  LoaderCircle,
} from "lucide-react";

import api from "../../services/api";
import { useAuth } from "../../context/AuthContext";

export default function Dashboard() {
  const { teacher } = useAuth();

  const [students, setStudents] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [dates, setDates] = useState([]);
  const [sessions, setSessions] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const today = new Date();

  const todayString = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0"),
  ].join("-");

  useEffect(() => {
    let active = true;

    const fetchDashboard = async () => {
      try {
        const [studentRes, subjectRes, dateRes] = await Promise.all([
          api.get("/students/"),
          api.get("/attendance/subjects"),
          api.get("/attendance/dates"),
        ]);

        if (!active) return;

        setStudents(studentRes.data);
        setSubjects(subjectRes.data);
        setDates(dateRes.data);

        const currentDate = dateRes.data.find(
          (item) => item.date === todayString
        );

        if (currentDate) {
          const response = await api.get(
            `/attendance/dates/${currentDate.id}/sessions`
          );

          if (active) {
            setSessions(response.data);
          }
        }
      } catch {
        if (active) {
          setError("Unable to load dashboard data.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    fetchDashboard();

    return () => {
      active = false;
    };
  }, [todayString]);

  const completedSessions = sessions.filter(
    (session) => session.status === "COMPLETED"
  ).length;

  const stats = [
    {
      title: "Total Students",
      value: students.length,
      icon: Users,
      color: "bg-indigo-50 text-indigo-600",
    },
    {
      title: "Total Subjects",
      value: subjects.length,
      icon: BookOpen,
      color: "bg-blue-50 text-blue-600",
    },
    {
      title: "Activated Dates",
      value: dates.length,
      icon: CalendarDays,
      color: "bg-amber-50 text-amber-600",
    },
    {
      title: "Completed Today",
      value: `${completedSessions}/${subjects.length}`,
      icon: CircleCheck,
      color: "bg-emerald-50 text-emerald-600",
    },
  ];

  const actions = [
    {
      title: "Register Student",
      description: "Enroll a new student",
      icon: UserPlus,
      path: "/students/register",
    },
    {
      title: "Take Attendance",
      description: "Manage subject sessions",
      icon: ScanFace,
      path: "/attendance",
    },
    {
      title: "View Reports",
      description: "Check attendance records",
      icon: ChartColumn,
      path: "/reports",
    },
  ];

  const statusStyles = {
    COMPLETED: "bg-emerald-100 text-emerald-700",
    IN_PROGRESS: "bg-amber-100 text-amber-700",
    NOT_STARTED: "bg-slate-100 text-slate-600",
    CANCELLED: "bg-red-100 text-red-700",
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-80">
        <LoaderCircle
          size={36}
          className="animate-spin text-indigo-600"
        />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl bg-red-50 text-red-700 p-5">
        {error}
      </div>
    );
  }

  return (
    <div className="space-y-8">

      <div className="flex flex-wrap justify-between items-center gap-4">

        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            Welcome back, {teacher?.name?.split(" ")[0]}
          </h1>

          <p className="text-slate-500 mt-2">
            Here's your classroom overview for today.
          </p>
        </div>

        <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-xl px-4 py-3 text-sm">

          <CalendarDays size={18} className="text-indigo-600" />

          {today.toLocaleDateString("en-IN", {
            weekday: "short",
            day: "numeric",
            month: "long",
            year: "numeric",
          })}

        </div>

      </div>

      {/* Statistics */}

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">

        {stats.map(({ title, value, icon: Icon, color }) => (
          <div
            key={title}
            className="bg-white border border-slate-200 rounded-2xl p-6"
          >
            <div className="flex items-center justify-between">

              <span className="text-sm text-slate-500">
                {title}
              </span>

              <div className={`p-3 rounded-xl ${color}`}>
                <Icon size={22} />
              </div>

            </div>

            <h2 className="mt-4 text-3xl font-bold">
              {value}
            </h2>
          </div>
        ))}

      </div>

      {/* Quick Actions */}

      <section>

        <h2 className="text-lg font-semibold mb-4">
          Quick Actions
        </h2>

        <div className="grid md:grid-cols-3 gap-5">

          {actions.map(({ title, description, icon: Icon, path }) => (
            <Link
              key={path}
              to={path}
              className="group flex items-center gap-4 bg-white border border-slate-200 rounded-2xl p-5 hover:border-indigo-400 hover:shadow-sm transition"
            >
              <div className="bg-indigo-50 text-indigo-600 p-3 rounded-xl">
                <Icon size={23} />
              </div>

              <div className="flex-1">
                <h3 className="font-semibold text-sm">
                  {title}
                </h3>

                <p className="text-xs text-slate-500 mt-1">
                  {description}
                </p>
              </div>

              <ArrowRight
                size={18}
                className="text-slate-400 group-hover:text-indigo-600"
              />

            </Link>
          ))}

        </div>
      </section>

      {/* Today's Sessions */}

      <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">

        <div className="flex justify-between items-center p-6 border-b border-slate-100">

          <h2 className="font-semibold text-lg">
            Today's Sessions
          </h2>

          <Link
            to="/attendance"
            className="text-indigo-600 text-sm font-medium"
          >
            Manage Attendance
          </Link>

        </div>

        {sessions.length === 0 ? (
          <div className="text-center py-14 px-4">

            <CalendarDays
              size={42}
              className="mx-auto text-slate-300"
            />

            <p className="mt-4 text-slate-500">
              No attendance date activated for today.
            </p>

            <Link
              to="/attendance"
              className="inline-block mt-5 bg-indigo-600 text-white px-5 py-2.5 rounded-lg text-sm hover:bg-indigo-700"
            >
              Manage Attendance
            </Link>

          </div>
        ) : (
          <div className="overflow-x-auto">

            <table className="w-full text-left text-sm">

              <thead className="bg-slate-50 text-slate-500">
                <tr>
                  <th className="px-6 py-4">Subject</th>
                  <th className="px-6 py-4">Teacher</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4">Started At</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {sessions.map((session) => (
                  <tr key={session.session_id}>

                    <td className="px-6 py-4 font-medium">
                      {session.subject_name}
                    </td>

                    <td className="px-6 py-4 text-slate-500">
                      {session.teacher_name || "—"}
                    </td>

                    <td className="px-6 py-4">

                      <span
                        className={`rounded-full px-3 py-1 text-xs font-medium whitespace-nowrap ${
                          statusStyles[session.status]
                        }`}
                      >
                        {session.status.replaceAll("_", " ")}
                      </span>

                    </td>

                    <td className="px-6 py-4 text-slate-500">
                      {session.started_at
                        ? new Date(
                            session.started_at
                          ).toLocaleTimeString("en-IN")
                        : "—"}
                    </td>

                  </tr>
                ))}
              </tbody>

            </table>

          </div>
        )}

      </section>

    </div>
  );
}