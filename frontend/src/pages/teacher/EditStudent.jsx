import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import {
  ArrowLeft,
  Save,
  LoaderCircle,
  UserRound,
} from "lucide-react";

import toast from "react-hot-toast";
import api from "../../services/api";

export default function EditStudent() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [rollNumber, setRollNumber] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const fetchStudent = async () => {
      try {
        const response = await api.get(`/students/${id}`);

        setName(response.data.name);
        setRollNumber(response.data.roll_number);
      } catch {
        toast.error("Student not found");
        navigate("/students", { replace: true });
      } finally {
        setLoading(false);
      }
    };

    fetchStudent();
  }, [id, navigate]);

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!name.trim() || !rollNumber.trim()) {
      toast.error("All fields are required");
      return;
    }

    setSaving(true);

    try {
      await api.put(`/students/${id}`, {
        name: name.trim(),
        roll_number: rollNumber.trim(),
      });

      toast.success("Student updated successfully");

      navigate("/students");
    } catch (error) {
      const detail = error.response?.data?.detail;

      toast.error(
        typeof detail === "string"
          ? detail
          : "Unable to update student"
      );
    } finally {
      setSaving(false);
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
    <div className="max-w-2xl">

      <Link
        to="/students"
        className="inline-flex items-center gap-2 text-slate-500 hover:text-indigo-600 text-sm mb-6"
      >
        <ArrowLeft size={18} />
        Back to Students
      </Link>

      <h1 className="text-3xl font-bold">
        Edit Student
      </h1>

      <p className="mt-2 text-slate-500">
        Update student information.
      </p>

      <div className="mt-7 bg-white border border-slate-200 rounded-2xl p-7">

        <div className="flex items-center gap-4 mb-7">

          <div className="bg-indigo-50 text-indigo-600 p-4 rounded-xl">
            <UserRound size={28} />
          </div>

          <div>
            <h2 className="font-semibold text-lg">
              Student Details
            </h2>

            <p className="text-sm text-slate-500">
              Student ID: {id}
            </p>
          </div>

        </div>

        <form onSubmit={handleSubmit} className="space-y-6">

          <div>

            <label
              htmlFor="name"
              className="block text-sm font-medium mb-2"
            >
              Full Name
            </label>

            <input
              id="name"
              type="text"
              value={name}
              maxLength={100}
              onChange={(e) => setName(e.target.value)}
              required
              className="w-full px-4 py-3 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500"
            />

          </div>

          <div>

            <label
              htmlFor="roll"
              className="block text-sm font-medium mb-2"
            >
              Roll Number
            </label>

            <input
              id="roll"
              type="text"
              value={rollNumber}
              maxLength={30}
              onChange={(e) => setRollNumber(e.target.value)}
              required
              className="w-full px-4 py-3 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500"
            />

          </div>

          <div className="bg-blue-50 text-blue-700 text-sm rounded-xl p-4">
            Existing attendance records and registered facial
            embeddings will remain unchanged.
          </div>

          <div className="flex gap-3">

            <button
              type="submit"
              disabled={saving}
              className="flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-3 rounded-xl disabled:opacity-50"
            >
              {saving ? (
                <LoaderCircle size={19} className="animate-spin" />
              ) : (
                <Save size={19} />
              )}

              {saving ? "Saving..." : "Save Changes"}
            </button>

            <Link
              to="/students"
              className="px-5 py-3 border border-slate-200 rounded-xl hover:bg-slate-50"
            >
              Cancel
            </Link>

          </div>

        </form>

      </div>

    </div>
  );
}