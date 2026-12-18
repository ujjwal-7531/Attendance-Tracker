import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import {
  Search,
  UserPlus,
  Pencil,
  KeyRound,
  Copy,
  X,
  Users,
  LoaderCircle,
} from "lucide-react";

import toast from "react-hot-toast";
import api from "../../services/api";

export default function Students() {
  const [students, setStudents] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [accessData, setAccessData] = useState(null);

  useEffect(() => {
    const fetchStudents = async () => {
      try {
        const response = await api.get("/students/");
        setStudents(response.data);
      } catch {
        toast.error("Failed to load students");
      } finally {
        setLoading(false);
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

  const getAccessCode = async (studentId) => {
    try {
      const response = await api.get(
        `/students/${studentId}/access-code`
      );

      setAccessData(response.data);
    } catch {
      toast.error("Unable to retrieve access code");
    }
  };

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(
        accessData.access_code
      );

      toast.success("Access code copied");
    } catch {
      toast.error("Unable to copy code");
    }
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

  return (
    <div className="space-y-7">

      {/* Header */}

      <div className="flex flex-wrap items-center justify-between gap-4">

        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            Students
          </h1>

          <p className="text-slate-500 mt-2">
            Manage registered students and their details.
          </p>
        </div>

        <Link
          to="/students/register"
          className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl px-5 py-3 text-sm font-medium transition"
        >
          <UserPlus size={19} />
          Register Student
        </Link>

      </div>

      {/* Student Count */}

      <div className="bg-white border border-slate-200 rounded-2xl p-6 flex items-center gap-5">

        <div className="bg-indigo-50 text-indigo-600 p-4 rounded-xl">
          <Users size={28} />
        </div>

        <div>
          <p className="text-sm text-slate-500">
            Total Registered Students
          </p>

          <h2 className="text-3xl font-bold mt-1">
            {students.length}
          </h2>
        </div>

      </div>

      {/* Student Table */}

      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">

        <div className="p-5 border-b border-slate-100">

          <div className="relative max-w-md">

            <Search
              size={19}
              className="absolute left-3 top-3 text-slate-400"
            />

            <input
              type="text"
              placeholder="Search by name or roll number..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full border border-slate-200 rounded-lg py-2.5 pl-10 pr-4 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
            />

          </div>
        </div>

        <div className="overflow-x-auto">

          <table className="w-full text-left text-sm">

            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="px-6 py-4">#</th>
                <th className="px-6 py-4">Student Name</th>
                <th className="px-6 py-4">Roll Number</th>
                <th className="px-6 py-4">Registered On</th>
                <th className="px-6 py-4">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">

              {filteredStudents.map((student, index) => (
                <tr
                  key={student.id}
                  className="hover:bg-slate-50 transition"
                >

                  <td className="px-6 py-4 text-slate-500">
                    {index + 1}
                  </td>

                  <td className="px-6 py-4">

                    <div className="flex items-center gap-3">

                      <div className="w-10 h-10 shrink-0 rounded-full bg-indigo-100 text-indigo-700 font-semibold flex items-center justify-center">
                        {student.name.charAt(0).toUpperCase()}
                      </div>

                      <span className="font-medium whitespace-nowrap">
                        {student.name}
                      </span>

                    </div>

                  </td>

                  <td className="px-6 py-4 text-slate-600">
                    {student.roll_number}
                  </td>

                  <td className="px-6 py-4 text-slate-500 whitespace-nowrap">
                    {new Date(
                      student.created_at
                    ).toLocaleDateString("en-IN")}
                  </td>

                  <td className="px-6 py-4">

                    <div className="flex items-center gap-3">

                      <Link
                        to={`/students/${student.id}/edit`}
                        className="flex items-center gap-1.5 bg-indigo-50 text-indigo-600 hover:bg-indigo-100 px-3 py-2 rounded-lg transition"
                      >
                        <Pencil size={15} />
                        Edit
                      </Link>

                      <button
                        onClick={() => getAccessCode(student.id)}
                        className="flex items-center gap-1.5 bg-amber-50 text-amber-700 hover:bg-amber-100 px-3 py-2 rounded-lg whitespace-nowrap transition"
                      >
                        <KeyRound size={15} />
                        Access Code
                      </button>

                    </div>

                  </td>

                </tr>
              ))}

            </tbody>

          </table>

          {filteredStudents.length === 0 && (
            <div className="py-16 text-center text-slate-400">
              No students found.
            </div>
          )}

        </div>

        <div className="px-6 py-4 text-sm text-slate-500 border-t border-slate-100">
          Showing {filteredStudents.length} of {students.length} students
        </div>

      </div>

      {/* Access Code Modal */}

      {accessData && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-5">

          <div
            role="dialog"
            aria-modal="true"
            aria-label="Student access code"
            className="bg-white rounded-2xl p-7 w-full max-w-md shadow-xl"
          >

            <div className="flex items-center justify-between">

              <h2 className="text-xl font-semibold">
                Student Access Code
              </h2>

              <button
                onClick={() => setAccessData(null)}
                aria-label="Close"
              >
                <X size={22} />
              </button>

            </div>

            <p className="mt-5 font-medium">
              {accessData.name}
            </p>

            <p className="text-sm text-slate-500">
              {accessData.roll_number}
            </p>

            <div className="mt-6 bg-slate-50 border border-slate-200 rounded-xl p-4 flex items-center justify-between">

              <span className="font-mono font-bold tracking-widest text-indigo-600">
                {accessData.access_code}
              </span>

              <button
                onClick={copyCode}
                aria-label="Copy access code"
              >
                <Copy size={20} />
              </button>

            </div>

            <p className="mt-4 text-sm text-slate-500">
              Share this code privately with the student to access
              their attendance report.
            </p>

            <button
              onClick={() => setAccessData(null)}
              className="mt-6 w-full bg-indigo-600 hover:bg-indigo-700 text-white py-3 rounded-xl"
            >
              Done
            </button>

          </div>

        </div>
      )}

    </div>
  );
}