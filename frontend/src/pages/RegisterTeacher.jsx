import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
  ScanFace,
  ArrowLeft,
  LoaderCircle,
  ShieldCheck,
} from "lucide-react";

import toast from "react-hot-toast";
import api from "../services/api";

export default function RegisterTeacher() {
  const navigate = useNavigate();

  const [loading, setLoading] = useState(false);

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    registration_code: "",
  });

  const handleChange = (event) => {
    setForm({
      ...form,
      [event.target.name]: event.target.value,
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (form.password !== form.confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }

    if (form.password.length < 10) {
      toast.error("Password must contain at least 10 characters");
      return;
    }

    setLoading(true);

    try {
      await api.post("/auth/register", {
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        registration_code: form.registration_code,
      });

      toast.success("Registration successful. Please log in.");

      navigate("/login", { replace: true });

    } catch (error) {
      const detail = error.response?.data?.detail;

      if (error.response?.status === 429) {
        toast.error("Too many attempts. Try again later.");
      } else {
        toast.error(
          typeof detail === "string"
            ? detail
            : "Registration failed. Check your details."
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const fields = [
    {
      label: "Full Name",
      name: "name",
      type: "text",
      placeholder: "Enter your full name",
    },
    {
      label: "Email Address",
      name: "email",
      type: "email",
      placeholder: "teacher@example.com",
    },
    {
      label: "Password",
      name: "password",
      type: "password",
      placeholder: "Minimum 10 characters",
    },
    {
      label: "Confirm Password",
      name: "confirmPassword",
      type: "password",
      placeholder: "Confirm your password",
    },
    {
      label: "Registration Code",
      name: "registration_code",
      type: "password",
      placeholder: "Enter authorized registration code",
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center px-5 py-12">

      <div className="w-full max-w-md">

        <Link
          to="/login"
          className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-indigo-600 mb-6"
        >
          <ArrowLeft size={17} />
          Back to Login
        </Link>

        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-8">

          <div className="inline-flex bg-indigo-600 rounded-xl p-3">
            <ScanFace size={30} className="text-white" />
          </div>

          <h1 className="mt-5 text-2xl font-bold">
            Teacher Registration
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Create your authorized teacher account.
          </p>

          <form
            onSubmit={handleSubmit}
            className="mt-7 space-y-5"
          >

            {fields.map((field) => (
              <div key={field.name}>

                <label
                  htmlFor={field.name}
                  className="block text-sm font-medium mb-2"
                >
                  {field.label}
                </label>

                <input
                  id={field.name}
                  name={field.name}
                  type={field.type}
                  value={form[field.name]}
                  placeholder={field.placeholder}
                  onChange={handleChange}
                  required
                  className="w-full border border-slate-200 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-indigo-500"
                />

              </div>
            ))}

            <div className="flex items-start gap-3 bg-indigo-50 rounded-xl p-4 text-sm text-indigo-700">

              <ShieldCheck size={22} className="shrink-0" />

              <p>
                Contact the system administrator to obtain
                your registration code.
              </p>

            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex justify-center items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-xl py-3 disabled:opacity-50"
            >
              {loading ? (
                <>
                  <LoaderCircle
                    size={20}
                    className="animate-spin"
                  />
                  Registering...
                </>
              ) : (
                "Create Account"
              )}
            </button>

          </form>

          <p className="text-center text-sm text-slate-500 mt-6">
            Already registered?{" "}
            <Link
              to="/login"
              className="text-indigo-600 font-semibold"
            >
              Sign In
            </Link>
          </p>

        </div>
      </div>
    </div>
  );
}