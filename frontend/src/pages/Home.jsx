import { Link } from "react-router-dom";

import {
  ScanFace,
  GraduationCap,
  ArrowRight,
  ShieldCheck,
  ChartColumn,
  CalendarCheck,
} from "lucide-react";

export default function Home() {
  return (
    <div className="min-h-screen bg-white">

      <header className="border-b border-slate-100">
        <nav className="max-w-7xl mx-auto px-6 py-5 flex items-center justify-between">

          <Link to="/" className="flex items-center gap-3">
            <div className="bg-indigo-600 p-2.5 rounded-xl">
              <ScanFace className="text-white" size={26} />
            </div>

            <span className="text-xl font-bold tracking-tight">
              Attend<span className="text-indigo-600">AI</span>
            </span>
          </Link>

          <Link
            to="/login"
            className="rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-slate-800 transition"
          >
            Teacher Login
          </Link>

        </nav>
      </header>

      <main className="max-w-7xl mx-auto px-6">

        <section className="py-24 lg:py-32 text-center">

          <div className="inline-flex items-center gap-2 bg-indigo-50 text-indigo-700 rounded-full px-4 py-2 text-sm font-medium">
            <ScanFace size={17} />
            AI-powered facial recognition
          </div>

          <h1 className="mt-8 text-5xl md:text-7xl font-bold tracking-tight leading-tight text-slate-900">
            Attendance made
            <br />
            <span className="text-indigo-600">
              simple.
            </span>
          </h1>

          <p className="mt-6 text-lg text-slate-500 max-w-xl mx-auto leading-relaxed">
            Manage classroom attendance with facial recognition
            and track subject-wise attendance in one place.
          </p>

          <div className="mt-10 flex flex-col sm:flex-row justify-center gap-4">

            <Link
              to="/student"
              className="flex items-center justify-center gap-3 rounded-xl bg-indigo-600 px-7 py-4 text-white font-medium hover:bg-indigo-700 transition"
            >
              <GraduationCap size={22} />
              Check Attendance
              <ArrowRight size={18} />
            </Link>

            <Link
              to="/login"
              className="flex items-center justify-center gap-3 rounded-xl border border-slate-200 px-7 py-4 font-medium hover:bg-slate-50 transition"
            >
              <ShieldCheck size={21} />
              Teacher Portal
            </Link>

          </div>
        </section>

        <section className="grid md:grid-cols-3 gap-6 pb-20">

          {[
            {
              icon: ScanFace,
              title: "Facial Recognition",
              description:
                "Identify registered students using deep learning.",
            },
            {
              icon: CalendarCheck,
              title: "Session Management",
              description:
                "Manage attendance independently for every subject.",
            },
            {
              icon: ChartColumn,
              title: "Attendance Insights",
              description:
                "View attendance percentages and detailed history.",
            },
          ].map(({ icon: Icon, title, description }) => (
            <div
              key={title}
              className="rounded-2xl border border-slate-200 p-7"
            >
              <div className="inline-flex bg-indigo-50 text-indigo-600 rounded-xl p-3">
                <Icon size={25} />
              </div>

              <h3 className="mt-5 font-semibold text-lg">
                {title}
              </h3>

              <p className="mt-2 text-slate-500 leading-relaxed">
                {description}
              </p>
            </div>
          ))}

        </section>

      </main>

      <footer className="border-t border-slate-100 py-6 text-center text-sm text-slate-400">
        AttendAI · Attendance Management System
      </footer>

    </div>
  );
}