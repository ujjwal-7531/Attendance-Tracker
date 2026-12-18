import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import {
  CalendarDays,
  Plus,
  ArrowRight,
  LoaderCircle,
  History,
} from "lucide-react";

import toast from "react-hot-toast";
import api from "../../services/api";

function getToday() {
  const date = new Date();

  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

export default function Attendance() {
  const [dates, setDates] = useState([]);
  const [selectedDate, setSelectedDate] = useState(getToday);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);

  const fetchDates = async () => {
    try {
      const response = await api.get("/attendance/dates");

      setDates(response.data);
    } catch {
      toast.error("Unable to load attendance dates");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDates();
  }, []);

  const activateDate = async (event) => {
    event.preventDefault();

    setCreating(true);

    try {
      await api.post("/attendance/dates", {
        attendance_date: selectedDate,
      });

      toast.success("Attendance date activated");

      await fetchDates();
    } catch (error) {
      const detail = error.response?.data?.detail;

      toast.error(
        typeof detail === "string"
          ? detail
          : "Unable to activate date"
      );
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-7">

      <div className="flex flex-wrap justify-between items-center gap-4">

        <div>
          <h1 className="text-3xl font-bold">
            Attendance
          </h1>

          <p className="mt-2 text-slate-500">
            Activate dates and manage subject sessions.
          </p>
        </div>

        <Link
          to="/history"
          className="flex items-center gap-2 bg-white border border-slate-200 px-5 py-3 rounded-xl text-sm font-medium hover:bg-slate-100"
        >
          <History size={19} />
          Attendance History
        </Link>

      </div>

      {/* Activate Date */}

      <div className="bg-white border border-slate-200 rounded-2xl p-6">

        <h2 className="text-lg font-semibold mb-5">
          Activate Attendance Date
        </h2>

        <form
          onSubmit={activateDate}
          className="flex flex-wrap gap-4"
        >
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            required
            className="border border-slate-200 px-4 py-3 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500"
          />

          <button
            type="submit"
            disabled={creating}
            className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-3 rounded-xl disabled:opacity-50"
          >
            {creating ? (
              <LoaderCircle size={19} className="animate-spin" />
            ) : (
              <Plus size={19} />
            )}

            Activate Date
          </button>
        </form>

      </div>

      {/* Activated Dates */}

      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">

        <div className="p-6 border-b border-slate-100">
          <h2 className="font-semibold text-lg">
            Activated Dates
          </h2>
        </div>

        {loading ? (
          <div className="flex justify-center py-16">
            <LoaderCircle className="animate-spin text-indigo-600" />
          </div>
        ) : dates.length === 0 ? (
          <div className="text-center py-16 text-slate-400">
            No attendance dates activated.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">

            {dates.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap justify-between items-center gap-4 p-6 hover:bg-slate-50 transition"
              >

                <div className="flex items-center gap-4">

                  <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl">
                    <CalendarDays size={25} />
                  </div>

                  <div>

                    <div className="flex items-center gap-3">

                      <h3 className="font-semibold">
                        {new Date(
                          `${item.date}T00:00:00`
                        ).toLocaleDateString("en-IN", {
                          weekday: "long",
                          day: "numeric",
                          month: "long",
                          year: "numeric",
                        })}
                      </h3>

                      {item.date === getToday() && (
                        <span className="text-xs bg-emerald-100 text-emerald-700 px-2 py-1 rounded-full">
                          Today
                        </span>
                      )}

                    </div>

                    <p className="mt-1 text-sm text-slate-500">
                      Activated by {item.created_by}
                    </p>

                  </div>
                </div>

                <Link
                  to={`/attendance/${item.id}/sessions`}
                  className="flex items-center gap-2 text-indigo-600 font-medium bg-indigo-50 hover:bg-indigo-100 rounded-xl px-4 py-3 text-sm"
                >
                  View Subjects
                  <ArrowRight size={17} />
                </Link>

              </div>
            ))}

          </div>
        )}
      </div>

    </div>
  );
}