import { useEffect, useRef, useState } from "react";

import {
  useNavigate,
  useParams,
} from "react-router-dom";

import {
  Camera,
  CameraOff,
  Pause,
  ClipboardCheck,
  Users,
  UserCheck,
  LoaderCircle,
} from "lucide-react";

import toast from "react-hot-toast";
import api from "../../services/api";
import { useAuth } from "../../context/AuthContext";


export default function LiveAttendance() {
  const { sessionId } = useParams();
  const { teacher } = useAuth();

  const navigate = useNavigate();

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const overlayRef = useRef(null);
  const streamRef = useRef(null);
  const runningRef = useRef(false);
  const versionRef = useRef(0);
  const requestRef = useRef(null);

  const [session, setSession] = useState(null);
  const [records, setRecords] = useState([]);
  const [cameraActive, setCameraActive] = useState(false);
  const [starting, setStarting] = useState(false);
  const [loading, setLoading] = useState(true);
  const [reviewing, setReviewing] = useState(false);
  const [message, setMessage] = useState("Camera is off");
  const [status, setStatus] = useState("IDLE");

  const fetchRecords = async () => {
    const response = await api.get(
      `/attendance/sessions/${sessionId}/records`
    );

    setRecords(response.data);
  };

  useEffect(() => {
    let active = true;

    const initialize = async () => {
      try {
        const [sessionRes, recordsRes] = await Promise.all([
          api.get(`/attendance/sessions/${sessionId}`),
          api.get(`/attendance/sessions/${sessionId}/records`),
        ]);

        if (!active) return;

        const data = sessionRes.data;

        if (data.status === "COMPLETED") {
          navigate(`/attendance/review/${sessionId}`, {
            replace: true,
          });
          return;
        }

        if (
          data.status !== "IN_PROGRESS" ||
          data.teacher_id !== teacher.id
        ) {
          toast.error("You cannot conduct this session");
          navigate("/attendance", { replace: true });
          return;
        }

        setSession(data);
        setRecords(recordsRes.data);

      } catch {
        if (active) {
          toast.error("Unable to load session");
          navigate("/attendance", { replace: true });
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    initialize();

    return () => {
      active = false;
      runningRef.current = false;
      versionRef.current += 1;

      streamRef.current?.getTracks().forEach((track) => {
        track.stop();
      });

      streamRef.current = null;
    };
  }, [sessionId, teacher.id, navigate]);

  const stopCamera = () => {
    runningRef.current = false;
    versionRef.current += 1;

    streamRef.current?.getTracks().forEach((track) => {
      track.stop();
    });

    streamRef.current = null;

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }

    const overlay = overlayRef.current;

    if (overlay) {
      const context = overlay.getContext("2d");
      context.clearRect(0, 0, overlay.width, overlay.height);
    }

    setCameraActive(false);
    setMessage("Camera paused");
    setStatus("IDLE");
  };

  const captureFrame = async () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;

    if (!video || video.readyState < 2) return null;

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    const context = canvas.getContext("2d");

    context.drawImage(
      video,
      0,
      0,
      canvas.width,
      canvas.height
    );

    return new Promise((resolve) => {
      canvas.toBlob(resolve, "image/jpeg", 0.85);
    });
  };

  const drawBoundingBox = (data) => {
    const overlay = overlayRef.current;
    const video = videoRef.current;

    if (!overlay || !video) return;

    overlay.width = video.videoWidth;
    overlay.height = video.videoHeight;

    const context = overlay.getContext("2d");

    context.clearRect(0, 0, overlay.width, overlay.height);

    if (!data.bounding_box) return;

    const [x1, y1, x2, y2] = data.bounding_box;

    let color = "#fbbf24";

    if (
      data.status === "MARKED" ||
      (data.status === "ALREADY_RECORDED" &&
        data.attendance === "PRESENT")
    ) {
      color = "#22c55e";
    }

    if (data.status === "UNKNOWN") {
      color = "#ef4444";
    }

    context.strokeStyle = color;
    context.lineWidth = 3;

    context.strokeRect(
      x1,
      y1,
      x2 - x1,
      y2 - y1
    );
  };

  const processFrame = async (version) => {
    const image = await captureFrame();

    if (
      !image ||
      !runningRef.current ||
      version !== versionRef.current
    ) {
      return;
    }

    const formData = new FormData();

    formData.append("image", image, "frame.jpg");

    const response = await api.post(
      `/recognition/${sessionId}/frame`,
      formData,
      { timeout: 60000 }
    );

    if (
      !runningRef.current ||
      version !== versionRef.current
    ) {
      return;
    }

    const data = response.data;

    setStatus(data.status);

    drawBoundingBox(data);

    switch (data.status) {
      case "MARKED":
        setMessage(`${data.name} — Present`);

        toast.success(`${data.name} marked present`);

        await fetchRecords();
        break;

      case "ALREADY_RECORDED":
        setMessage(
          `${data.name} — ${data.attendance || "Already recorded"}`
        );
        break;

      case "VERIFYING":
        setMessage(
          `Verifying ${data.frame_count}/${data.required_frames}`
        );
        break;

      case "UNKNOWN":
        setMessage("Unknown student");
        break;

      case "MULTIPLE_FACES":
        setMessage("Only one student at a time");
        break;

      case "NO_FACE":
        setMessage("Waiting for student...");
        break;

      default:
        setMessage(data.message || "Processing...");
    }
  };

  const recognitionLoop = async (version) => {
    while (
      runningRef.current &&
      version === versionRef.current
    ) {
      try {
        requestRef.current = processFrame(version);

        await requestRef.current;

      } catch (error) {
        if (version === versionRef.current) {
          stopCamera();

          toast.error(
            error.response?.data?.detail ||
            "Recognition interrupted"
          );
        }

        break;
      }

      await new Promise((resolve) => {
        setTimeout(resolve, 200);
      });
    }
  };

  const startCamera = async () => {
    if (starting || runningRef.current) return;

    setStarting(true);

    const version = ++versionRef.current;

    try {
      await requestRef.current?.catch(() => {});

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 640 },
          height: { ideal: 480 },
          facingMode: "user",
        },
        audio: false,
      });

      if (
        !videoRef.current ||
        version !== versionRef.current
      ) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }

      streamRef.current = stream;
      videoRef.current.srcObject = stream;

      await videoRef.current.play();

      if (version !== versionRef.current) return;

      await fetchRecords();

      if (version !== versionRef.current) return;

      runningRef.current = true;

      setCameraActive(true);
      setMessage("Waiting for student...");

      recognitionLoop(version);

    } catch {
      stopCamera();
      toast.error("Unable to start camera");
    } finally {
      setStarting(false);
    }
  };

  const reviewAttendance = async () => {
    setReviewing(true);

    stopCamera();

    await requestRef.current?.catch(() => {});

    navigate(`/attendance/review/${sessionId}`);
  };

  const present = records.filter(
    (record) => record.status === "PRESENT"
  );

  const remaining = records.filter(
    (record) => record.status !== "PRESENT"
  );

  if (loading || !session) {
    return (
      <div className="flex justify-center py-20">
        <LoaderCircle
          size={36}
          className="animate-spin text-indigo-600"
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">

      {/* Header */}

      <div className="flex flex-wrap items-center justify-between gap-4">

        <div>
          <h1 className="text-3xl font-bold">
            Live Attendance
          </h1>

          <p className="mt-2 text-slate-500">
            {session.subject_name} · {session.date} ·{" "}
            {session.teacher_name}
          </p>
        </div>

        <button
          onClick={reviewAttendance}
          disabled={reviewing || starting}
          className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-3 rounded-xl disabled:opacity-50"
        >
          <ClipboardCheck size={20} />
          Review Attendance
        </button>

      </div>

      {/* Statistics */}

      <div className="grid grid-cols-3 gap-4">

        {[
          {
            label: "Total",
            value: records.length,
            icon: Users,
            color: "text-indigo-600",
          },
          {
            label: "Present",
            value: present.length,
            icon: UserCheck,
            color: "text-emerald-600",
          },
          {
            label: "Remaining",
            value: remaining.length,
            icon: Users,
            color: "text-amber-600",
          },
        ].map(({ label, value, icon: Icon, color }) => (
          <div
            key={label}
            className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6"
          >
            <Icon size={23} className={color} />

            <p className="text-sm text-slate-500 mt-3">
              {label}
            </p>

            <h2 className={`text-3xl font-bold mt-1 ${color}`}>
              {value}
            </h2>
          </div>
        ))}

      </div>

      <div className="grid xl:grid-cols-5 gap-6">

        {/* Camera Section */}

        <div className="xl:col-span-3 bg-white rounded-2xl border border-slate-200 p-5">

          <div className="flex justify-between items-center mb-5">

            <h2 className="font-semibold text-lg">
              Camera Feed
            </h2>

            <span
              className={`text-xs rounded-full px-3 py-1.5 font-medium ${
                cameraActive
                  ? "bg-emerald-100 text-emerald-700"
                  : "bg-slate-100 text-slate-500"
              }`}
            >
              {cameraActive ? "LIVE" : "OFFLINE"}
            </span>

          </div>

          <div className="relative aspect-[4/3] bg-slate-950 rounded-xl overflow-hidden">

            <video
              ref={videoRef}
              autoPlay
              muted
              playsInline
              className="w-full h-full object-fill -scale-x-100"
            />

            <canvas
              ref={overlayRef}
              className="absolute inset-0 w-full h-full -scale-x-100 pointer-events-none"
            />

            {!cameraActive && (
              <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-400">

                <CameraOff size={55} />

                <p className="mt-4">
                  Camera is off
                </p>

              </div>
            )}

          </div>

          <canvas ref={canvasRef} className="hidden" />

          <div
            className={`mt-4 p-4 rounded-xl font-medium text-center ${
              status === "MARKED"
                ? "bg-emerald-50 text-emerald-700"
                : status === "UNKNOWN"
                ? "bg-red-50 text-red-600"
                : "bg-slate-100 text-slate-700"
            }`}
          >
            {message}
          </div>

          <div className="mt-5">

            {!cameraActive ? (
              <button
                onClick={startCamera}
                disabled={starting || reviewing}
                className="w-full flex justify-center items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl py-3 disabled:opacity-50"
              >
                <Camera size={20} />

                {starting ? "Starting..." : "Start Camera"}
              </button>
            ) : (
              <button
                onClick={stopCamera}
                className="w-full flex justify-center items-center gap-2 bg-amber-500 hover:bg-amber-600 text-white rounded-xl py-3"
              >
                <Pause size={20} />
                Pause Camera
              </button>
            )}

          </div>

        </div>

        {/* Student List */}

        <div className="xl:col-span-2 bg-white border border-slate-200 rounded-2xl overflow-hidden">

          <div className="p-5 border-b border-slate-100">

            <h2 className="font-semibold text-lg">
              Attendance Status
            </h2>

            <div className="mt-4 h-2 bg-slate-100 rounded-full overflow-hidden">

              <div
                className="bg-emerald-500 h-full transition-all"
                style={{
                  width: records.length
                    ? `${(present.length / records.length) * 100}%`
                    : "0%",
                }}
              />

            </div>

          </div>

          <div className="max-h-[550px] overflow-y-auto divide-y divide-slate-100">

            {[...present, ...remaining].map((record) => (
              <div
                key={record.student_id}
                className="p-4 flex items-center justify-between gap-3"
              >

                <div>
                  <p className="text-sm font-medium">
                    {record.name}
                  </p>

                  <p className="text-xs text-slate-500 mt-1">
                    {record.roll_number}
                  </p>
                </div>

                <span
                  className={`text-xs font-medium rounded-full px-3 py-1.5 ${
                    record.status === "PRESENT"
                      ? "bg-emerald-100 text-emerald-700"
                      : record.status === "ABSENT"
                      ? "bg-red-100 text-red-700"
                      : "bg-amber-100 text-amber-700"
                  }`}
                >
                  {record.status}
                </span>

              </div>
            ))}

          </div>

        </div>

      </div>

    </div>
  );
}