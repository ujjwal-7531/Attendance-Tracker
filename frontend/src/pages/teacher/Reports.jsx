import { useEffect, useState } from "react";

import {
  Search,
  Users,
  CircleCheck,
  CircleX,
  Percent,
  LoaderCircle,
  AlertTriangle,
  ChartColumn,
} from "lucide-react";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from "recharts";

import toast from "react-hot-toast";
import api from "../../services/api";


export default function Reports() {
  const [students, setStudents] = useState([]);
  const [search, setSearch] = useState("");
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [subjectFilter, setSubjectFilter] = useState("");

  useEffect(() => {
    const fetchStudents = async () => {
      try {
        const response = await api.get("/students/");
        setStudents(response.data);
      } catch {
        toast.error("Unable to load students");
      }
    };

    fetchStudents();
  }, []);

  const filteredStudents = students.filter((student) => {
    const query = search.trim().toLowerCase();

    return (
      student.name.toLowerCase().includes(query) ||
      student.roll_number.toLowerCase().includes(query)
    );
  });

  const fetchReport = async (studentId) => {
    setLoading(true);
    setReport(null);
    setSubjectFilter("");
    setSearch("");

    try {
      const response = await api.get(
        `/students/${studentId}/report`
      );

      setReport(response.data);
    } catch {
      toast.error("Unable to retrieve attendance report");
    } finally {
      setLoading(false);
    }
  };

  const classesRequired = (present, total) => {
    return Math.max(0, Math.ceil((0.75 * total - present) / 0.25));
  };

  const filteredHistory = report?.history.filter(
    (record) =>
      !subjectFilter || record.subject === subjectFilter
  );

  return (
    <div className="space-y-7">

      {/* Header */}

      <div>
        <h1 className="text-3xl font-bold">
          Attendance Reports
        </h1>

        <p className="mt-2 text-slate-500">
          Analyze individual student attendance and performance.
        </p>
      </div>

      {/* Search */}

      <div className="bg-white rounded-2xl border border-slate-200 p-6">

        <h2 className="font-semibold mb-4">
          Find Student
        </h2>

        <div className="relative">

          <Search
            size={20}
            className="absolute left-4 top-3.5 text-slate-400"
          />

          <input
            type="text"
            placeholder="Search by student name or roll number..."
            value={search}
            disabled={loading}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full border border-slate-200 rounded-xl py-3 pl-12 pr-4 outline-none focus:ring-2 focus:ring-indigo-500"
          />

          {search.trim() && (
            <div className="absolute top-full mt-2 w-full z-20 bg-white border border-slate-200 rounded-xl shadow-lg max-h-64 overflow-y-auto">

              {filteredStudents.length > 0 ? (
                filteredStudents.map((student) => (
                  <button
                    key={student.id}
                    onClick={() => fetchReport(student.id)}
                    className="w-full text-left px-5 py-4 hover:bg-indigo-50 border-b border-slate-100"
                  >
                    <p className="font-medium">
                      {student.name}
                    </p>

                    <p className="text-sm text-slate-500">
                      {student.roll_number}
                    </p>
                  </button>
                ))
              ) : (
                <p className="p-5 text-slate-400">
                  No students found.
                </p>
              )}

            </div>
          )}

        </div>

      </div>

      {/* Loading */}

      {loading && (
        <div className="flex justify-center py-20">
          <LoaderCircle
            size={36}
            className="animate-spin text-indigo-600"
          />
        </div>
      )}

      {/* Empty State */}

      {!report && !loading && (
        <div className="bg-white border border-slate-200 rounded-2xl py-20 text-center">

          <ChartColumn
            size={52}
            className="mx-auto text-slate-300"
          />

          <h3 className="mt-5 text-lg font-semibold">
            Select a student
          </h3>

          <p className="mt-2 text-slate-500">
            Search for a student to view their attendance report.
          </p>

        </div>
      )}

      {report && (
        <>
          {/* Student Information */}

          <div className="bg-indigo-600 rounded-2xl p-7 text-white">

            <div className="flex flex-wrap items-center justify-between gap-5">

              <div className="flex items-center gap-5">

                <div className="w-16 h-16 rounded-full bg-white/20 flex items-center justify-center text-2xl font-bold">
                  {report.name.charAt(0).toUpperCase()}
                </div>

                <div>
                  <h2 className="text-2xl font-bold">
                    {report.name}
                  </h2>

                  <p className="text-indigo-100 mt-1">
                    Roll Number: {report.roll_number}
                  </p>
                </div>

              </div>

              <div>
                <p className="text-indigo-100 text-sm">
                  Overall Attendance
                </p>

                <h2 className="text-4xl font-bold mt-1">
                  {report.overall_percentage !== null
                    ? `${report.overall_percentage}%`
                    : "N/A"}
                </h2>
              </div>

            </div>

          </div>

          {/* Statistics */}

          <div className="grid grid-cols-2 xl:grid-cols-4 gap-5">

            {[
              {
                title: "Total Classes",
                value: report.total_classes,
                icon: Users,
                color: "text-indigo-600",
              },
              {
                title: "Present",
                value: report.total_present,
                icon: CircleCheck,
                color: "text-emerald-600",
              },
              {
                title: "Absent",
                value: report.total_absent,
                icon: CircleX,
                color: "text-red-600",
              },
              {
                title: "Below 75%",
                value: report.subjects.filter(
                  (subject) =>
                    subject.percentage !== null &&
                    subject.percentage < 75
                ).length,
                icon: Percent,
                color: "text-amber-600",
              },
            ].map(({ title, value, icon: Icon, color }) => (
              <div
                key={title}
                className="bg-white border border-slate-200 rounded-2xl p-6"
              >

                <div className="flex justify-between items-center">
                  <p className="text-sm text-slate-500">
                    {title}
                  </p>

                  <Icon size={23} className={color} />
                </div>

                <h2 className={`text-3xl font-bold mt-4 ${color}`}>
                  {value}
                </h2>

              </div>
            ))}

          </div>

          {/* Attendance Chart */}

          <div className="bg-white border border-slate-200 rounded-2xl p-6">

            <h2 className="text-lg font-semibold">
              Subject-wise Attendance
            </h2>

            <p className="text-sm text-slate-500 mt-1 mb-6">
              Minimum attendance benchmark: 75%
            </p>

            <ResponsiveContainer width="100%" height={320}>

              <BarChart
                data={report.subjects}
                margin={{
                  top: 15,
                  right: 20,
                  left: 0,
                  bottom: 5,
                }}
              >

                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#e2e8f0"
                />

                <XAxis
                  dataKey="subject_name"
                  axisLine={false}
                  tickLine={false}
                  fontSize={13}
                />

                <YAxis
                  domain={[0, 100]}
                  tickFormatter={(value) => `${value}%`}
                  axisLine={false}
                  tickLine={false}
                  fontSize={12}
                />

                <Tooltip
                  formatter={(value) => [
                    `${value}%`,
                    "Attendance",
                  ]}
                />

                <ReferenceLine
                  y={75}
                  stroke="#ef4444"
                  strokeDasharray="5 5"
                  label={{
                    value: "75%",
                    position: "insideTopRight",
                    fill: "#ef4444",
                  }}
                />

                <Bar
                  dataKey="percentage"
                  fill="#4f46e5"
                  radius={[7, 7, 0, 0]}
                  maxBarSize={65}
                />

              </BarChart>

            </ResponsiveContainer>

          </div>

          {/* Subject Breakdown */}

          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">

            <div className="p-6 border-b border-slate-100">
              <h2 className="font-semibold text-lg">
                Subject Breakdown
              </h2>
            </div>

            <div className="overflow-x-auto">

              <table className="w-full text-left text-sm">

                <thead className="bg-slate-50 text-slate-500">
                  <tr>
                    <th className="px-5 py-4">Subject</th>
                    <th className="px-5 py-4">Total</th>
                    <th className="px-5 py-4">Present</th>
                    <th className="px-5 py-4">Absent</th>
                    <th className="px-5 py-4">Attendance</th>
                    <th className="px-5 py-4">Status</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">

                  {report.subjects.map((subject) => (
                    <tr
                      key={subject.subject_id}
                      className="hover:bg-slate-50"
                    >

                      <td className="px-5 py-4 font-medium">
                        {subject.subject_name}
                      </td>

                      <td className="px-5 py-4">
                        {subject.total_classes}
                      </td>

                      <td className="px-5 py-4 text-emerald-600 font-medium">
                        {subject.present}
                      </td>

                      <td className="px-5 py-4 text-red-600 font-medium">
                        {subject.absent}
                      </td>

                      <td className="px-5 py-4">

                        {subject.percentage !== null ? (
                          <div className="min-w-28">

                            <p className="font-medium">
                              {subject.percentage}%
                            </p>

                            <div className="mt-2 h-2 rounded-full bg-slate-100 overflow-hidden">

                              <div
                                className={`h-full rounded-full ${
                                  subject.percentage >= 75
                                    ? "bg-emerald-500"
                                    : "bg-red-500"
                                }`}
                                style={{
                                  width: `${subject.percentage}%`,
                                }}
                              />

                            </div>

                          </div>
                        ) : (
                          <span className="text-slate-400">
                            No classes
                          </span>
                        )}

                      </td>

                      <td className="px-5 py-4">

                        {subject.percentage === null ? (
                          <span className="text-slate-400">
                            —
                          </span>
                        ) : subject.percentage >= 75 ? (
                          <span className="bg-emerald-100 text-emerald-700 px-3 py-1 rounded-full text-xs">
                            Satisfactory
                          </span>
                        ) : (
                          <span className="bg-red-100 text-red-700 px-3 py-1 rounded-full text-xs">
                            Shortage
                          </span>
                        )}

                      </td>

                    </tr>
                  ))}

                </tbody>

              </table>

            </div>

          </div>

          {/* Attendance Shortage */}

          {report.subjects.some(
            (subject) =>
              subject.percentage !== null &&
              subject.percentage < 75
          ) && (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-6">

              <div className="flex items-center gap-3 text-amber-800">

                <AlertTriangle size={23} />

                <h2 className="font-semibold text-lg">
                  Attendance Shortage
                </h2>

              </div>

              <div className="mt-4 space-y-3">

                {report.subjects
                  .filter(
                    (subject) =>
                      subject.percentage !== null &&
                      subject.percentage < 75
                  )
                  .map((subject) => (
                    <p
                      key={subject.subject_id}
                      className="text-sm text-amber-800"
                    >
                      <strong>{subject.subject_name}:</strong>{" "}
                      Attend the next{" "}
                      <strong>
                        {classesRequired(
                          subject.present,
                          subject.total_classes
                        )}
                      </strong>{" "}
                      consecutive classes to reach at least 75%.
                    </p>
                  ))}

              </div>

            </div>
          )}

          {/* Attendance History */}

          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">

            <div className="flex flex-wrap justify-between items-center gap-4 p-6">

              <h2 className="font-semibold text-lg">
                Attendance History
              </h2>

              <select
                value={subjectFilter}
                onChange={(e) => setSubjectFilter(e.target.value)}
                className="border border-slate-200 rounded-xl px-4 py-2 text-sm"
              >
                <option value="">All Subjects</option>

                {report.subjects.map((subject) => (
                  <option
                    key={subject.subject_id}
                    value={subject.subject_name}
                  >
                    {subject.subject_name}
                  </option>
                ))}

              </select>

            </div>

            <div className="overflow-x-auto">

              <table className="w-full text-left text-sm">

                <thead className="bg-slate-50 text-slate-500">
                  <tr>
                    <th className="px-6 py-4">Date</th>
                    <th className="px-6 py-4">Subject</th>
                    <th className="px-6 py-4">Status</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">

                  {filteredHistory.map((record) => (
                    <tr
                      key={`${record.date}-${record.subject}`}
                      className="hover:bg-slate-50"
                    >

                      <td className="px-6 py-4">
                        {new Date(
                          `${record.date}T00:00:00`
                        ).toLocaleDateString("en-IN")}
                      </td>

                      <td className="px-6 py-4 font-medium">
                        {record.subject}
                      </td>

                      <td className="px-6 py-4">

                        <span
                          className={`text-xs font-medium rounded-full px-3 py-1.5 ${
                            record.status === "PRESENT"
                              ? "bg-emerald-100 text-emerald-700"
                              : "bg-red-100 text-red-700"
                          }`}
                        >
                          {record.status}
                        </span>

                      </td>

                    </tr>
                  ))}

                </tbody>

              </table>

              {filteredHistory.length === 0 && (
                <p className="text-center py-12 text-slate-400">
                  No attendance records found.
                </p>
              )}

            </div>

          </div>
        </>
      )}

    </div>
  );
}