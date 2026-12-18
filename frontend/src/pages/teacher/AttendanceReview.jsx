import { useEffect, useState } from "react";

import {
  Link,
  useNavigate,
  useParams,
} from "react-router-dom";

import {
  ArrowLeft,
  Camera,
  CheckCircle2,
  LoaderCircle,
  Search,
} from "lucide-react";

import toast from "react-hot-toast";
import api from "../../services/api";
import { useAuth } from "../../context/AuthContext";


export default function AttendanceReview() {
  const { sessionId } = useParams();
  const { teacher } = useAuth();

  const navigate = useNavigate();

  const [session, setSession] = useState(null);
  const [records, setRecords] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(null);
  const [finalizing, setFinalizing] = useState(false);

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("ALL");

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [sessionRes, recordsRes] = await Promise.all([
          api.get(`/attendance/sessions/${sessionId}`),
          api.get(`/attendance/sessions/${sessionId}/records`),
        ]);

        setSession(sessionRes.data);
        setRecords(recordsRes.data);

      } catch {
        toast.error("Unable to load attendance");
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [sessionId]);

  const updateAttendance = async (studentId, status) => {
    setSaving(studentId);

    try {
      await api.patch(
        `/attendance/sessions/${sessionId}/records`,
        {
          student_id: studentId,
          status,
        }
      );

      setRecords((previous) =>
        previous.map((record) =>
          record.student_id === studentId
            ? {
                ...record,
                status,
                marking_method: "MANUAL",
              }
            : record
        )
      );

      toast.success("Attendance updated");
    } catch (error) {
      toast.error(
        error.response?.data?.detail ||
        "Unable to update attendance"
      );
    } finally {
      setSaving(null);
    }
  };

  const finalizeAttendance = async () => {
    const confirmed = window.confirm(
      `Finalize attendance?\n\n` +
      `Present: ${present}\n` +
      `Absent after finalization: ${absent + pending}\n\n` +
      `All pending students will be marked absent.`
    );

    if (!confirmed) return;

    setFinalizing(true);

    try {
      const response = await api.post(
        `/attendance/sessions/${sessionId}/finalize`
      );

      toast.success(
        `Finalized: ${response.data.present} present, ` +
        `${response.data.absent} absent`
      );

      navigate("/history", { replace: true });

    } catch (error) {
      toast.error(
        error.response?.data?.detail ||
        "Unable to finalize attendance"
      );
    } finally {
      setFinalizing(false);
    }
  };

  const present = records.filter(
    (record) => record.status === "PRESENT"
  ).length;

  const absent = records.filter(
    (record) => record.status === "ABSENT"
  ).length;

  const pending = records.filter(
    (record) => record.status === "PENDING"
  ).length;

  const filteredRecords = records.filter((record) => {
    const query = search.trim().toLowerCase();

    const matchesSearch =
      record.name.toLowerCase().includes(query) ||
      record.roll_number.toLowerCase().includes(query);

    const matchesFilter =
      filter === "ALL" || record.status === filter;

    return matchesSearch && matchesFilter;
  });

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

  if (!session) {
    return <p>Attendance session unavailable.</p>;
  }

  const isCompleted = session.status === "COMPLETED";

  const canEdit =
    teacher.id === session.teacher_id &&
    ["IN_PROGRESS", "COMPLETED"].includes(session.status);

  return (
    <div className="space-y-7">

      <Link
        to={
          isCompleted
            ? "/history"
            : `/attendance/${session.date_id}/sessions`
        }
        className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-indigo-600"
      >
        <ArrowLeft size={18} />
        Back
      </Link>

      {/* Header */}

      <div className="flex flex-wrap justify-between items-center gap-4">

        <div>
          <h1 className="text-3xl font-bold">
            {isCompleted
              ? "Attendance Details"
              : "Review Attendance"}
          </h1>

          <p className="mt-2 text-slate-500">
            {session.subject_name} · {session.date} ·{" "}
            {session.teacher_name}
          </p>

          {session.completed_at && (
            <p className="text-sm text-slate-400 mt-1">
              Finalized on{" "}
              {new Date(
                session.completed_at
              ).toLocaleString("en-IN")}
            </p>
          )}
        </div>

        {!isCompleted && canEdit && (
          <div className="flex flex-wrap gap-3">

            <Link
              to={`/attendance/live/${sessionId}`}
              className="flex items-center gap-2 border border-indigo-200 text-indigo-600 rounded-xl px-4 py-3"
            >
              <Camera size={18} />
              Resume Camera
            </Link>

            <button
              onClick={finalizeAttendance}
              disabled={
                finalizing ||
                saving !== null ||
                records.length === 0
              }
              className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-3 rounded-xl disabled:opacity-50"
            >
              <CheckCircle2 size={19} />

              {finalizing ? "Finalizing..." : "Finalize Attendance"}
            </button>

          </div>
        )}

        {isCompleted && (
          <span className="flex items-center gap-2 bg-emerald-100 text-emerald-700 rounded-full px-4 py-2 text-sm">
            <CheckCircle2 size={18} />
            Completed
          </span>
        )}

      </div>

      {/* Statistics */}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">

        {[
          {
            title: "Total Students",
            value: records.length,
            color: "text-indigo-600",
          },
          {
            title: "Present",
            value: present,
            color: "text-emerald-600",
          },
          {
            title: "Absent",
            value: absent,
            color: "text-red-600",
          },
          {
            title: "Pending",
            value: pending,
            color: "text-amber-600",
          },
        ].map((item) => (
          <div
            key={item.title}
            className="bg-white border border-slate-200 rounded-2xl p-6"
          >
            <p className="text-sm text-slate-500">
              {item.title}
            </p>

            <h2 className={`text-3xl font-bold mt-3 ${item.color}`}>
              {item.value}
            </h2>
          </div>
        ))}

      </div>

      {!isCompleted && pending > 0 && (
        <div className="rounded-xl bg-amber-50 border border-amber-200 text-amber-800 p-4 text-sm">
          {pending} pending students will be marked absent
          when attendance is finalized.
        </div>
      )}

      {/* Attendance Table */}

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">

        <div className="flex flex-wrap gap-4 p-5 border-b border-slate-100">

          <div className="relative flex-1 min-w-48">

            <Search
              size={18}
              className="absolute left-3 top-3 text-slate-400"
            />

            <input
              type="text"
              placeholder="Search student..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full border border-slate-200 rounded-lg py-2.5 pl-10 pr-4 outline-none focus:ring-2 focus:ring-indigo-500"
            />

          </div>

          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="border border-slate-200 rounded-lg px-4 py-2.5"
          >
            <option value="ALL">All Students</option>
            <option value="PRESENT">Present</option>
            <option value="ABSENT">Absent</option>
            <option value="PENDING">Pending</option>
          </select>

        </div>

        <div className="overflow-x-auto">

          <table className="w-full text-left text-sm">

            <thead className="bg-slate-50 text-slate-500">

              <tr>
                <th className="px-5 py-4">#</th>
                <th className="px-5 py-4">Student</th>
                <th className="px-5 py-4">Roll Number</th>
                <th className="px-5 py-4">Status</th>
                <th className="px-5 py-4">Method</th>

                {canEdit && (
                  <th className="px-5 py-4">Correction</th>
                )}
              </tr>

            </thead>

            <tbody className="divide-y divide-slate-100">

              {filteredRecords.map((record, index) => (
                <tr
                  key={record.student_id}
                  className="hover:bg-slate-50"
                >

                  <td className="px-5 py-4">
                    {index + 1}
                  </td>

                  <td className="px-5 py-4 font-medium whitespace-nowrap">
                    {record.name}
                  </td>

                  <td className="px-5 py-4 text-slate-500">
                    {record.roll_number}
                  </td>

                  <td className="px-5 py-4">

                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        record.status === "PRESENT"
                          ? "bg-emerald-100 text-emerald-700"
                          : record.status === "ABSENT"
                          ? "bg-red-100 text-red-700"
                          : "bg-amber-100 text-amber-700"
                      }`}
                    >
                      {record.status}
                    </span>

                  </td>

                  <td className="px-5 py-4 text-slate-500">
                    {record.marking_method || "—"}
                  </td>

                  {canEdit && (
                    <td className="px-5 py-4">

                      <div className="flex gap-2">

                        <button
                          onClick={() =>
                            updateAttendance(
                              record.student_id,
                              "PRESENT"
                            )
                          }
                          disabled={
                            saving !== null ||
                            finalizing ||
                            record.status === "PRESENT"
                          }
                          className="bg-emerald-50 text-emerald-700 hover:bg-emerald-100 rounded-lg px-3 py-2 text-xs disabled:opacity-40"
                        >
                          Present
                        </button>

                        <button
                          onClick={() =>
                            updateAttendance(
                              record.student_id,
                              "ABSENT"
                            )
                          }
                          disabled={
                            saving !== null ||
                            finalizing ||
                            record.status === "ABSENT"
                          }
                          className="bg-red-50 text-red-700 hover:bg-red-100 rounded-lg px-3 py-2 text-xs disabled:opacity-40"
                        >
                          Absent
                        </button>

                      </div>

                    </td>
                  )}

                </tr>
              ))}

            </tbody>

          </table>

          {filteredRecords.length === 0 && (
            <div className="text-center text-slate-400 py-14">
              No matching students.
            </div>
          )}

        </div>

      </div>

    </div>
  );
}