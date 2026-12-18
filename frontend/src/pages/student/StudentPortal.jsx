import { useState } from "react";
import { Link } from "react-router-dom";

import {
  ScanFace,
  GraduationCap,
  KeyRound,
  Search,
  ArrowLeft,
  LoaderCircle,
  CircleCheck,
  CircleX,
  BookOpen,
  AlertTriangle,
  CalendarDays,
  LogOut,
  Eye,
  EyeOff,
} from "lucide-react";

import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
} from "recharts";

import toast from "react-hot-toast";
import api from "../../services/api";


export default function StudentPortal() {
  const [rollNumber, setRollNumber] = useState("");
  const [accessCode, setAccessCode] = useState("");
  const [showCode, setShowCode] = useState(false);

  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [subjectFilter, setSubjectFilter] = useState("");

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!rollNumber.trim() || !accessCode.trim()) {
      toast.error("Please fill in all fields");
      return;
    }

    if (!/^[a-fA-F0-9]{12}$/.test(accessCode.trim())) {
      toast.error("Enter a valid 12-character access code");
      return;
    }

    setLoading(true);

    try {
      const response = await api.post("/public/attendance", {
        roll_number: rollNumber.trim(),
        access_code: accessCode.trim().toUpperCase(),
      });

      setReport(response.data);
      setAccessCode("");
      setShowCode(false);

      toast.success("Attendance retrieved successfully");
    } catch (error) {
      const detail = error.response?.data?.detail;

      toast.error(
        typeof detail === "string"
          ? detail
          : "Unable to retrieve attendance"
      );
    } finally {
      setLoading(false);
    }
  };

  const clearReport = () => {
    setReport(null);
    setRollNumber("");
    setAccessCode("");
    setSubjectFilter("");
    setShowCode(false);
  };

  const classesRequired = (present, total) => {
    return Math.max(
      0,
      Math.ceil((0.75 * total - present) / 0.25)
    );
  };

  const chartData = report
    ? [
        {
          name: "Present",
          value: report.total_present,
          color: "#10b981",
        },
        {
          name: "Absent",
          value: report.total_absent,
          color: "#f43f5e",
        },
      ]
    : [];

  const filteredHistory = report?.history.filter(
    (record) =>
      !subjectFilter || record.subject === subjectFilter
  );

  return (
    <div className="min-h-screen bg-slate-50">

      {/* Navbar */}

      <header className="bg-white border-b border-slate-200">

        <nav className="max-w-7xl mx-auto px-6 py-5 flex items-center justify-between">

          <Link to="/" className="flex items-center gap-3">

            <div className="bg-indigo-600 p-2.5 rounded-xl">
              <ScanFace size={26} className="text-white" />
            </div>

            <span className="text-xl font-bold">
              Attend<span className="text-indigo-600">AI</span>
            </span>

          </Link>

          {report ? (
            <button
              onClick={clearReport}
              className="flex items-center gap-2 text-sm font-medium text-red-600 bg-red-50 hover:bg-red-100 px-4 py-2.5 rounded-xl"
            >
              <LogOut size={17} />
              Close Report
            </button>
          ) : (
            <Link
              to="/"
              className="flex items-center gap-2 text-sm text-slate-500 hover:text-indigo-600"
            >
              <ArrowLeft size={17} />
              Back to Home
            </Link>
          )}

        </nav>

      </header>

      {/* Attendance Lookup Form */}

      {!report && (
        <main className="flex items-center justify-center px-5 py-16">

          <div className="w-full max-w-md">

            <div className="text-center mb-8">

              <div className="inline-flex bg-indigo-100 text-indigo-600 p-5 rounded-2xl">
                <GraduationCap size={42} />
              </div>

              <h1 className="mt-6 text-3xl font-bold tracking-tight">
                Check Your Attendance
              </h1>

              <p className="mt-3 text-slate-500">
                View your subject-wise attendance and class history.
              </p>

            </div>

            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-8">

              <form onSubmit={handleSubmit} className="space-y-6">

                <div>

                  <label
                    htmlFor="rollNumber"
                    className="block text-sm font-medium mb-2"
                  >
                    Roll Number
                  </label>

                  <div className="relative">

                    <GraduationCap
                      size={20}
                      className="absolute left-3 top-3.5 text-slate-400"
                    />

                    <input
                      id="rollNumber"
                      type="text"
                      placeholder="Enter your roll number"
                      value={rollNumber}
                      maxLength={30}
                      onChange={(e) =>
                        setRollNumber(e.target.value)
                      }
                      required
                      className="w-full border border-slate-200 rounded-xl py-3 pl-11 pr-4 outline-none focus:ring-2 focus:ring-indigo-500"
                    />

                  </div>

                </div>

                <div>

                  <label
                    htmlFor="accessCode"
                    className="block text-sm font-medium mb-2"
                  >
                    Access Code
                  </label>

                  <div className="relative">

                    <KeyRound
                      size={19}
                      className="absolute left-3 top-3.5 text-slate-400"
                    />

                    <input
                      id="accessCode"
                      type={showCode ? "text" : "password"}
                      placeholder="Enter your access code"
                      value={accessCode}
                      onChange={(e) =>
                        setAccessCode(e.target.value)
                      }
                      maxLength={12}
                      autoComplete="off"
                      required
                      className="w-full border border-slate-200 rounded-xl py-3 px-11 outline-none focus:ring-2 focus:ring-indigo-500"
                    />

                    <button
                      type="button"
                      onClick={() => setShowCode(!showCode)}
                      aria-label={
                        showCode ? "Hide code" : "Show code"
                      }
                      className="absolute right-3 top-3.5 text-slate-400"
                    >
                      {showCode ? (
                        <EyeOff size={19} />
                      ) : (
                        <Eye size={19} />
                      )}
                    </button>

                  </div>

                  <p className="mt-2 text-xs text-slate-400">
                    Contact your teacher to obtain your access code.
                  </p>

                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-3.5 rounded-xl transition disabled:opacity-50"
                >
                  {loading ? (
                    <>
                      <LoaderCircle
                        size={20}
                        className="animate-spin"
                      />
                      Fetching Attendance...
                    </>
                  ) : (
                    <>
                      <Search size={20} />
                      Check Attendance
                    </>
                  )}
                </button>

              </form>
            </div>

          </div>

        </main>
      )}

      {/* Student Report */}

      {report && (
        <main className="max-w-7xl mx-auto px-5 md:px-8 py-10 space-y-8">

          {/* Student Details */}

          <div className="bg-indigo-600 rounded-2xl p-7 md:p-9 text-white">

            <div className="flex flex-wrap justify-between items-center gap-6">

              <div className="flex items-center gap-5">

                <div className="w-16 h-16 rounded-full bg-white/20 text-2xl font-bold flex items-center justify-center">
                  {report.name.charAt(0).toUpperCase()}
                </div>

                <div>

                  <p className="text-indigo-200 text-sm">
                    Student Attendance Report
                  </p>

                  <h1 className="text-2xl md:text-3xl font-bold mt-1">
                    {report.name}
                  </h1>

                  <p className="mt-2 text-indigo-100">
                    Roll Number: {report.roll_number}
                  </p>

                </div>

              </div>

              <div>

                <p className="text-sm text-indigo-100">
                  Overall Attendance
                </p>

                <h2 className="text-5xl font-bold mt-2">
                  {report.overall_percentage !== null
                    ? `${report.overall_percentage}%`
                    : "N/A"}
                </h2>

              </div>

            </div>

          </div>

          {/* Attendance Overview */}

          <div className="grid lg:grid-cols-3 gap-6">

            <div className="lg:col-span-2 grid sm:grid-cols-2 gap-5">

              {[
                {
                  title: "Total Classes",
                  value: report.total_classes,
                  icon: BookOpen,
                  color: "text-indigo-600 bg-indigo-50",
                },
                {
                  title: "Classes Attended",
                  value: report.total_present,
                  icon: CircleCheck,
                  color: "text-emerald-600 bg-emerald-50",
                },
                {
                  title: "Classes Missed",
                  value: report.total_absent,
                  icon: CircleX,
                  color: "text-red-600 bg-red-50",
                },
                {
                  title: "Subjects Below 75%",
                  value: report.subjects.filter(
                    (subject) =>
                      subject.percentage !== null &&
                      subject.percentage < 75
                  ).length,
                  icon: AlertTriangle,
                  color: "text-amber-600 bg-amber-50",
                },
              ].map(({ title, value, icon: Icon, color }) => (
                <div
                  key={title}
                  className="bg-white rounded-2xl border border-slate-200 p-6"
                >

                  <div className={`inline-flex rounded-xl p-3 ${color}`}>
                    <Icon size={24} />
                  </div>

                  <h2 className="text-3xl font-bold mt-4">
                    {value}
                  </h2>

                  <p className="text-slate-500 text-sm mt-2">
                    {title}
                  </p>

                </div>
              ))}

            </div>

            {/* Donut Chart */}

            <div className="bg-white rounded-2xl border border-slate-200 p-6">

              <h2 className="font-semibold text-lg">
                Attendance Overview
              </h2>

              {report.total_classes > 0 ? (
                <>
                  <ResponsiveContainer width="100%" height={250}>

                    <PieChart>

                      <Pie
                        data={chartData}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={65}
                        outerRadius={95}
                        paddingAngle={3}
                        stroke="none"
                      >

                        {chartData.map((entry) => (
                          <Cell
                            key={entry.name}
                            fill={entry.color}
                          />
                        ))}

                      </Pie>

                      <Tooltip />

                    </PieChart>

                  </ResponsiveContainer>

                  <div className="flex justify-center gap-6">

                    <div className="flex items-center gap-2 text-sm">
                      <span className="w-3 h-3 bg-emerald-500 rounded-full" />
                      Present
                    </div>

                    <div className="flex items-center gap-2 text-sm">
                      <span className="w-3 h-3 bg-rose-500 rounded-full" />
                      Absent
                    </div>

                  </div>
                </>
              ) : (
                <p className="text-slate-400 text-center py-20">
                  No classes conducted.
                </p>
              )}

            </div>

          </div>

          {/* Subject Cards */}

          <section>

            <h2 className="text-xl font-bold mb-5">
              Subject-wise Attendance
            </h2>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">

              {report.subjects.map((subject) => {
                const percentage = subject.percentage;

                const hasClasses = percentage !== null;

                const satisfactory =
                  hasClasses && percentage >= 75;

                return (
                  <div
                    key={subject.subject_id}
                    className="bg-white border border-slate-200 rounded-2xl p-6"
                  >

                    <div className="flex justify-between items-center">

                      <h3 className="text-xl font-semibold">
                        {subject.subject_name}
                      </h3>

                      <span
                        className={`px-3 py-1.5 rounded-full text-xs font-medium ${
                          !hasClasses
                            ? "bg-slate-100 text-slate-500"
                            : satisfactory
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-red-100 text-red-700"
                        }`}
                      >
                        {!hasClasses
                          ? "No Classes"
                          : satisfactory
                          ? "Satisfactory"
                          : "Shortage"}
                      </span>

                    </div>

                    <h2
                      className={`text-4xl font-bold mt-6 ${
                        !hasClasses
                          ? "text-slate-400"
                          : satisfactory
                          ? "text-emerald-600"
                          : "text-red-500"
                      }`}
                    >
                      {hasClasses ? `${percentage}%` : "—"}
                    </h2>

                    <div className="mt-5 h-2.5 bg-slate-100 rounded-full overflow-hidden">

                      <div
                        className={`h-full rounded-full ${
                          satisfactory
                            ? "bg-emerald-500"
                            : "bg-red-500"
                        }`}
                        style={{
                          width: `${percentage ?? 0}%`,
                        }}
                      />

                    </div>

                    <div className="grid grid-cols-3 gap-3 mt-6">

                      <div>
                        <p className="text-xs text-slate-500">
                          Total
                        </p>

                        <p className="font-bold mt-1">
                          {subject.total_classes}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-slate-500">
                          Present
                        </p>

                        <p className="font-bold mt-1 text-emerald-600">
                          {subject.present}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-slate-500">
                          Absent
                        </p>

                        <p className="font-bold mt-1 text-red-500">
                          {subject.absent}
                        </p>
                      </div>

                    </div>

                    {hasClasses && !satisfactory && (
                      <div className="mt-5 bg-amber-50 text-amber-800 rounded-xl p-3 text-sm">

                        Attend the next{" "}
                        <strong>
                          {classesRequired(
                            subject.present,
                            subject.total_classes
                          )}
                        </strong>{" "}
                        consecutive classes to reach 75%.

                      </div>
                    )}

                  </div>
                );
              })}

            </div>

          </section>

          {/* Attendance History */}

          <section className="bg-white rounded-2xl border border-slate-200 overflow-hidden">

            <div className="flex flex-wrap items-center justify-between gap-4 p-6">

              <div className="flex items-center gap-3">

                <CalendarDays
                  size={23}
                  className="text-indigo-600"
                />

                <h2 className="font-semibold text-lg">
                  Attendance History
                </h2>

              </div>

              <select
                value={subjectFilter}
                onChange={(e) =>
                  setSubjectFilter(e.target.value)
                }
                className="border border-slate-200 rounded-xl px-4 py-2.5 text-sm"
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

                      <td className="px-6 py-4 whitespace-nowrap">

                        {new Date(
                          `${record.date}T00:00:00`
                        ).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}

                      </td>

                      <td className="px-6 py-4 font-medium">
                        {record.subject}
                      </td>

                      <td className="px-6 py-4">

                        <span
                          className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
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
                <div className="text-center py-12 text-slate-400">
                  No attendance records found.
                </div>
              )}

            </div>

          </section>

        </main>
      )}

      <footer className="text-center text-sm text-slate-400 py-8">
        AttendAI · Student Attendance Portal
      </footer>

    </div>
  );
}