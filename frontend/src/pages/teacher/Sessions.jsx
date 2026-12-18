import { useEffect, useState } from "react";

import {
  Link,
  useNavigate,
  useParams,
} from "react-router-dom";

import {
  ArrowLeft,
  BookOpen,
  Camera,
  Eye,
  LoaderCircle,
  Play,
} from "lucide-react";

import toast from "react-hot-toast";
import api from "../../services/api";
import { useAuth } from "../../context/AuthContext";

const statusStyles = {
  NOT_STARTED: "bg-slate-100 text-slate-600",
  IN_PROGRESS: "bg-amber-100 text-amber-700",
  COMPLETED: "bg-emerald-100 text-emerald-700",
  CANCELLED: "bg-red-100 text-red-600",
};

export default function Sessions() {
  const { dateId } = useParams();
  const { teacher } = useAuth();

  const navigate = useNavigate();

  const [sessions, setSessions] = useState([]);
  const [date, setDate] = useState("");
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(null);

  useEffect(() => {
    const fetchSessions = async () => {
      try {
        const [sessionRes, dateRes] = await Promise.all([
          api.get(`/attendance/dates/${dateId}/sessions`),
          api.get("/attendance/dates"),
        ]);

        setSessions(sessionRes.data);

        const selected = dateRes.data.find(
          (item) => item.id === Number(dateId)
        );

        setDate(selected?.date || "");
      } catch {
        toast.error("Unable to load sessions");
      } finally {
        setLoading(false);
      }
    };

    fetchSessions();
  }, [dateId]);

  const startSession = async (sessionId) => {
    setStarting(sessionId);

    try {
      await api.post(
        `/attendance/sessions/${sessionId}/start`
      );

      toast.success("Attendance started");

      navigate(`/attendance/live/${sessionId}`);
    } catch (error) {
      const detail = error.response?.data?.detail;

      toast.error(
        typeof detail === "string"
          ? detail
          : "Unable to start attendance"
      );
    } finally {
      setStarting(null);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <LoaderCircle
          size={36}
          className="animate-spin text-indigo-600"
        />
      </div>
    );
  }

  return (
    <div className="space-y-7">

      <Link
        to="/attendance"
        className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-indigo-600"
      >
        <ArrowLeft size={18} />
        Back to Attendance
      </Link>

      <div>
        <h1 className="text-3xl font-bold">
          Subject Sessions
        </h1>

        <p className="mt-2 text-slate-500">
          {date &&
            new Date(`${date}T00:00:00`).toLocaleDateString(
              "en-IN",
              {
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric",
              }
            )}
        </p>
      </div>

      <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-6">

        {sessions.map((session) => (
          <div
            key={session.session_id}
            className="bg-white rounded-2xl border border-slate-200 p-6"
          >

            <div className="flex items-center justify-between">

              <div className="bg-indigo-50 text-indigo-600 rounded-xl p-3">
                <BookOpen size={25} />
              </div>

              <span
                className={`text-xs px-3 py-1.5 rounded-full font-medium ${
                  statusStyles[session.status]
                }`}
              >
                {session.status.replaceAll("_", " ")}
              </span>

            </div>

            <h2 className="text-2xl font-bold mt-5">
              {session.subject_name}
            </h2>

            <p className="text-sm text-slate-500 mt-3">
              Teacher: {session.teacher_name || "Not assigned"}
            </p>

            <p className="text-sm text-slate-500 mt-2">
              Started:{" "}
              {session.started_at
                ? new Date(
                    session.started_at
                  ).toLocaleTimeString("en-IN")
                : "—"}
            </p>

            <div className="mt-6">

              {session.status === "NOT_STARTED" && (
                <button
                  disabled={starting !== null}
                  onClick={() => startSession(session.session_id)}
                  className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl py-3 disabled:opacity-50"
                >
                  <Play size={18} />
                  Start Attendance
                </button>
              )}

              {session.status === "IN_PROGRESS" &&
                session.teacher_id === teacher.id && (
                  <Link
                    to={`/attendance/live/${session.session_id}`}
                    className="w-full flex items-center justify-center gap-2 bg-amber-500 hover:bg-amber-600 text-white rounded-xl py-3"
                  >
                    <Camera size={19} />
                    Resume Attendance
                  </Link>
                )}

              {session.status === "IN_PROGRESS" &&
                session.teacher_id !== teacher.id && (
                  <button
                    disabled
                    className="w-full bg-slate-100 text-slate-500 rounded-xl py-3"
                  >
                    Another teacher is taking attendance
                  </button>
                )}

              {session.status === "COMPLETED" && (
                <Link
                  to={`/attendance/review/${session.session_id}`}
                  className="w-full flex items-center justify-center gap-2 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 rounded-xl py-3"
                >
                  <Eye size={18} />
                  View Attendance
                </Link>
              )}

              {session.status === "CANCELLED" && (
                <button
                  disabled
                  className="w-full bg-red-50 text-red-600 rounded-xl py-3"
                >
                  Cancelled
                </button>
              )}

            </div>
          </div>
        ))}

      </div>
    </div>
  );
}