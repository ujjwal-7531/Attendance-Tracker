import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";

import {
  ScanFace,
  LayoutDashboard,
  Users,
  UserPlus,
  CalendarDays,
  ChartColumn,
  LogOut,
  Menu,
  X,
  History as HistoryIcon,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";

const navigation = [
  {
    name: "Attendance History",
    path: "/history",
    icon: HistoryIcon,
 },
  {
    name: "Dashboard",
    path: "/dashboard",
    icon: LayoutDashboard,
  },
  {
    name: "Students",
    path: "/students",
    icon: Users,
  },
  {
    name: "Register Student",
    path: "/students/register",
    icon: UserPlus,
  },
  {
    name: "Attendance",
    path: "/attendance",
    icon: CalendarDays,
  },
  {
    name: "Reports",
    path: "/reports",
    icon: ChartColumn,
  },
];

export default function DashboardLayout() {
  const { teacher, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className="min-h-screen bg-slate-50">

      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 bg-black/40 z-30 lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-slate-950
        flex flex-col transition-transform duration-300
        ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}
        lg:translate-x-0`}
      >

        <div className="flex items-center justify-between px-6 h-20 border-b border-slate-800">

          <div className="flex items-center gap-3">
            <div className="bg-indigo-600 p-2 rounded-xl">
              <ScanFace size={25} className="text-white" />
            </div>

            <span className="text-xl font-bold text-white">
              Attend<span className="text-indigo-400">AI</span>
            </span>
          </div>

          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden text-slate-400"
            aria-label="Close sidebar"
          >
            <X size={22} />
          </button>

        </div>

        <nav className="flex-1 px-4 py-7 space-y-2">

          <p className="text-xs uppercase tracking-widest text-slate-500 px-3 mb-5">
            Main Menu
          </p>

          {navigation.map(({ name, path, icon: Icon }) => (
            <NavLink
              key={path}
              to={path}
              end={path === "/students"}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-xl
                text-sm font-medium transition ${
                  isActive
                    ? "bg-indigo-600 text-white"
                    : "text-slate-400 hover:bg-slate-800 hover:text-white"
                }`
              }
            >
              <Icon size={20} />
              {name}
            </NavLink>
          ))}

        </nav>

        <div className="border-t border-slate-800 p-5">

          <div className="flex items-center gap-3 mb-5">

            <div className="h-10 w-10 shrink-0 rounded-full bg-indigo-600 flex items-center justify-center text-white font-semibold">
              {teacher?.name?.charAt(0).toUpperCase()}
            </div>

            <div className="min-w-0">
              <p className="text-white text-sm font-medium truncate">
                {teacher?.name}
              </p>

              <p className="text-slate-400 text-xs truncate">
                {teacher?.email}
              </p>
            </div>

          </div>

          <button
            onClick={handleLogout}
            className="flex items-center gap-3 text-red-400 hover:bg-red-500/10 rounded-lg w-full p-3 transition"
          >
            <LogOut size={19} />
            Logout
          </button>

        </div>

      </aside>

      <div className="lg:ml-64">

        <header className="h-20 bg-white border-b border-slate-200 px-5 md:px-8 flex items-center justify-between">

          <div className="flex items-center gap-4">

            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden"
              aria-label="Open sidebar"
            >
              <Menu size={24} />
            </button>

            <h2 className="font-semibold text-slate-800">
              Teacher Portal
            </h2>

          </div>

          <div className="flex items-center gap-3">

            <div className="hidden sm:block text-right">
              <p className="text-sm font-semibold">
                {teacher?.name}
              </p>

              <p className="text-xs text-slate-500">
                Teacher
              </p>
            </div>

            <div className="h-10 w-10 rounded-full bg-indigo-100 text-indigo-700 font-bold flex items-center justify-center">
              {teacher?.name?.charAt(0).toUpperCase()}
            </div>

          </div>

        </header>

        <main className="p-5 md:p-8">
          <Outlet />
        </main>

      </div>

    </div>
  );
}