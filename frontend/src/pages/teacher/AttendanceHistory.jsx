import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import {
  Eye,
  LoaderCircle,
  History,
} from "lucide-react";

import api from "../../services/api";
import toast from "react-hot-toast";

export default function AttendanceHistory() {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [subjects, setSubjects] = useState([]);

  const [dateFilter, setDateFilter] = useState("");
  const [subjectFilter, setSubjectFilter] = useState("");

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const [historyRes, subjectsRes] = await Promise.all([
          api.get("/attendance/history"),
          api.get("/attendance/subjects"),
        ]);

        setRecords(historyRes.data);
        setSubjects(subjectsRes.data);

      } catch {
        toast.error("Unable to load attendance history");
      } finally {
        setLoading(false);
      }
    };

    fetchHistory();
  }, []);

  const filteredRecords = records.filter((record) => {
    return (
      (!dateFilter || record.date === dateFilter) &&
      (!subjectFilter || record.subject_name === subjectFilter)
    );
  });

  // const subjects = [
  //   ...new Set(records.map((item) => item.subject_name)),
  // ].sort();

  return (
    <div className="space-y-7">

      <div>
        <h1 className="text-3xl font-bold">
          Attendance History
        </h1>

        <p className="mt-2 text-slate-500">
          View all finalized classroom attendance sessions.
        </p>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-6 flex items-center gap-4">

        <div className="bg-indigo-50 text-indigo-600 p-4 rounded-xl">
          <History size={28} />
        </div>

        <div>
          <p className="text-sm text-slate-500">
            Total Classes Conducted
          </p>

          <h2 className="text-3xl font-bold">
            {records.length}
          </h2>
        </div>

      </div>

      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">

        {/* Filters */}

        <div className="flex flex-wrap gap-4 p-5 border-b border-slate-100">

          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="border border-slate-200 rounded-lg px-4 py-2.5"
          />

          <select
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            className="border border-slate-200 rounded-lg px-4 py-2.5"
          >
            <option value="">All Subjects</option>

            {subjects.map((subject) => (
              <option key={subject.id} value={subject.name}>
                {subject.name}
              </option>
            ))}
          </select>

          <button
            onClick={() => {
              setDateFilter("");
              setSubjectFilter("");
            }}
            className="text-indigo-600 text-sm font-medium"
          >
            Clear Filters
          </button>

        </div>

        {loading ? (
          <div className="flex justify-center py-16">
            <LoaderCircle className="animate-spin text-indigo-600" />
          </div>
        ) : (
          <div className="overflow-x-auto">

            <table className="w-full text-left text-sm">

              <thead className="bg-slate-50 text-slate-500">
                <tr>
                  <th className="px-5 py-4">Date</th>
                  <th className="px-5 py-4">Subject</th>
                  <th className="px-5 py-4">Teacher</th>
                  <th className="px-5 py-4">Total</th>
                  <th className="px-5 py-4">Present</th>
                  <th className="px-5 py-4">Absent</th>
                  <th className="px-5 py-4">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">

                {filteredRecords.map((record) => (
                  <tr
                    key={record.session_id}
                    className="hover:bg-slate-50"
                  >

                    <td className="px-5 py-4 whitespace-nowrap">
                      {new Date(
                        `${record.date}T00:00:00`
                      ).toLocaleDateString("en-IN")}
                    </td>

                    <td className="px-5 py-4 font-semibold">
                      {record.subject_name}
                    </td>

                    <td className="px-5 py-4 whitespace-nowrap">
                      {record.teacher_name}
                    </td>

                    <td className="px-5 py-4">
                      {record.total}
                    </td>

                    <td className="px-5 py-4">
                      <span className="bg-emerald-100 text-emerald-700 px-3 py-1 rounded-full">
                        {record.present}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <span className="bg-red-100 text-red-700 px-3 py-1 rounded-full">
                        {record.absent}
                      </span>
                    </td>

                    <td className="px-5 py-4">

                      <Link
                        to={`/attendance/review/${record.session_id}`}
                        className="flex items-center gap-2 text-indigo-600 font-medium whitespace-nowrap"
                      >
                        <Eye size={17} />
                        View Details
                      </Link>

                    </td>

                  </tr>
                ))}

              </tbody>

            </table>

            {filteredRecords.length === 0 && (
              <p className="text-center text-slate-400 py-14">
                No completed sessions found.
              </p>
            )}

          </div>
        )}

      </div>

    </div>
  );
}