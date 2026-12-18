import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import {
  Camera,
  CameraOff,
  ScanFace,
  RotateCcw,
  Save,
  LoaderCircle,
  ArrowLeft,
  CheckCircle2,
} from "lucide-react";

import toast from "react-hot-toast";
import api from "../../services/api";

const REQUIRED_SAMPLES = 15;

export default function RegisterStudent() {
  const { id } = useParams();
  const navigate = useNavigate();

  const isReEnrollment = Boolean(id);

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const versionRef = useRef(0);

  const [name, setName] = useState("");
  const [rollNumber, setRollNumber] = useState("");

  const [cameraActive, setCameraActive] = useState(false);
  const [capturing, setCapturing] = useState(false);
  const [samples, setSamples] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [consent, setConsent] = useState(false);
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    if (id) {
      api.get(`/students/${id}`)
        .then((response) => {
          setName(response.data.name);
          setRollNumber(response.data.roll_number);
        })
        .catch(() => {
          toast.error("Unable to load student");
          navigate("/students");
        });
    }

    return () => {
      versionRef.current += 1;

      streamRef.current?.getTracks().forEach((track) => {
        track.stop();
      });

      streamRef.current = null;
    };
  }, [id, navigate]);

  const stopCamera = () => {
    versionRef.current += 1;

    streamRef.current?.getTracks().forEach((track) => {
      track.stop();
    });

    streamRef.current = null;

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }

    setCameraActive(false);
    setCapturing(false);
  };

  const startCamera = async () => {
    if (starting || cameraActive || !consent) return;

    setStarting(true);

    const version = ++versionRef.current;

    try {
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

      if (version === versionRef.current) {
        setCameraActive(true);
      }
    } catch {
      stopCamera();
      toast.error("Unable to access webcam");
    } finally {
      setStarting(false);
    }
  };

  const captureFrame = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;

    if (!video || video.readyState < 2) {
      throw new Error("Camera is not ready");
    }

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

    return new Promise((resolve, reject) => {
      canvas.toBlob(
        (blob) => {
          if (blob) {
            resolve(blob);
          } else {
            reject(new Error("Capture failed"));
          }
        },
        "image/jpeg",
        0.9
      );
    });
  };

  const captureSamples = async () => {
    if (!cameraActive || capturing) return;

    const version = ++versionRef.current;

    setCapturing(true);
    setSamples([]);

    const captured = [];

    try {
      for (let i = 0; i < REQUIRED_SAMPLES; i++) {
        if (version !== versionRef.current) return;

        const image = await captureFrame();

        if (version !== versionRef.current) return;

        captured.push(image);

        setSamples([...captured]);

        await new Promise((resolve) => {
          setTimeout(resolve, 700);
        });
      }

      if (version === versionRef.current) {
        stopCamera();
        toast.success("15 samples captured successfully");
      }
    } catch {
      stopCamera();
      toast.error("Unable to capture samples");
    } finally {
      if (version === versionRef.current) {
        setCapturing(false);
      }
    }
  };

  const resetSamples = () => {
    stopCamera();
    setSamples([]);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!name.trim() || !rollNumber.trim()) {
      toast.error("Student details are required");
      return;
    }

    if (!consent) {
      toast.error("Student consent is required");
      return;
    }

    if (samples.length !== REQUIRED_SAMPLES) {
      toast.error("Capture all 15 samples");
      return;
    }

    const formData = new FormData();

    if (!isReEnrollment) {
      formData.append("name", name.trim());
      formData.append("roll_number", rollNumber.trim());
    }

    samples.forEach((image, index) => {
      formData.append(
        "images",
        image,
        `sample_${index + 1}.jpg`
      );
    });

    setSubmitting(true);

    try {
      if (isReEnrollment) {
        await api.put(
          `/students/${id}/face`,
          formData,
          { timeout: 120000 }
        );

        toast.success("Facial data updated successfully");
      } else {
        await api.post(
          "/students/register",
          formData,
          { timeout: 120000 }
        );

        toast.success("Student registered successfully");
      }

      stopCamera();
      setSamples([]);

      navigate("/students");

    } catch (error) {
      const detail = error.response?.data?.detail;

      toast.error(
        typeof detail === "string"
          ? detail
          : "Registration failed. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const progress = (samples.length / REQUIRED_SAMPLES) * 100;

  const getInstruction = () => {
    if (samples.length === 15) return "Capture complete";
    if (!capturing) return "Position your face inside the camera";
    if (samples.length < 5) return "Look straight";
    if (samples.length < 8) return "Turn slightly left";
    if (samples.length < 11) return "Turn slightly right";
    if (samples.length < 13) return "Tilt your head slightly";

    return "Look straight and smile";
  };

  return (
    <div className="space-y-6">

      <Link
        to="/students"
        className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-indigo-600"
      >
        <ArrowLeft size={18} />
        Back to Students
      </Link>

      <div>
        <h1 className="text-3xl font-bold tracking-tight">
          {isReEnrollment
            ? "Update Facial Data"
            : "Register Student"}
        </h1>

        <p className="mt-2 text-slate-500">
          Capture facial samples for attendance recognition.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="grid lg:grid-cols-2 gap-6"
      >

        {/* Student Information */}

        <div className="space-y-6">

          <div className="bg-white rounded-2xl border border-slate-200 p-6">

            <h2 className="text-lg font-semibold mb-6">
              Student Information
            </h2>

            <div className="space-y-5">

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
                  disabled={isReEnrollment || submitting}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter student's full name"
                  maxLength={100}
                  required
                  className="w-full border border-slate-200 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-indigo-500 disabled:bg-slate-100"
                />
              </div>

              <div>
                <label
                  htmlFor="rollNumber"
                  className="block text-sm font-medium mb-2"
                >
                  Roll Number
                </label>

                <input
                  id="rollNumber"
                  type="text"
                  value={rollNumber}
                  disabled={isReEnrollment || submitting}
                  onChange={(e) => setRollNumber(e.target.value)}
                  placeholder="Enter roll number"
                  maxLength={30}
                  required
                  className="w-full border border-slate-200 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-indigo-500 disabled:bg-slate-100"
                />
              </div>

            </div>

          </div>

          {/* Instructions */}

          <div className="bg-indigo-50 rounded-2xl p-6">

            <div className="flex items-center gap-3 text-indigo-700 mb-4">
              <ScanFace size={23} />

              <h3 className="font-semibold">
                Capture Instructions
              </h3>
            </div>

            <ul className="space-y-3 text-sm text-indigo-800">

              {[
                "Ensure only one student is visible.",
                "Use adequate lighting.",
                "Follow the instructions on the camera.",
                "Keep the same student throughout all captures.",
                "Verify student details before submitting.",
              ].map((instruction) => (
                <li
                  key={instruction}
                  className="flex items-start gap-2"
                >
                  <CheckCircle2
                    size={17}
                    className="shrink-0 mt-0.5"
                  />

                  {instruction}
                </li>
              ))}

            </ul>

          </div>

          <label className="flex items-start gap-3 text-sm text-slate-600">

            <input
              type="checkbox"
              checked={consent}
              disabled={submitting || capturing}
              onChange={(e) => {
                setConsent(e.target.checked);

                if (!e.target.checked) {
                  resetSamples();
                }
              }}
              className="mt-1 accent-indigo-600"
            />

            The student has consented to facial enrollment
            for attendance purposes.

          </label>

        </div>

        {/* Camera Section */}

        <div className="bg-white border border-slate-200 rounded-2xl p-6">

          <div className="flex items-center justify-between mb-5">

            <h2 className="text-lg font-semibold">
              Facial Enrollment
            </h2>

            <span
              className={`px-3 py-1 rounded-full text-xs font-medium ${
                cameraActive
                  ? "bg-emerald-100 text-emerald-700"
                  : "bg-slate-100 text-slate-500"
              }`}
            >
              {cameraActive ? "Camera Active" : "Camera Off"}
            </span>

          </div>

          <div className="relative aspect-[4/3] bg-slate-950 rounded-xl overflow-hidden">

            <video
              ref={videoRef}
              autoPlay
              muted
              playsInline
              className="w-full h-full object-cover -scale-x-100"
            />

            {!cameraActive && (
              <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-400">

                {samples.length === REQUIRED_SAMPLES ? (
                  <>
                    <CheckCircle2
                      size={60}
                      className="text-emerald-400"
                    />

                    <p className="mt-4 text-emerald-400">
                      All samples captured
                    </p>
                  </>
                ) : (
                  <>
                    <CameraOff size={52} />

                    <p className="mt-4 text-sm">
                      Camera preview
                    </p>
                  </>
                )}

              </div>
            )}

            {cameraActive && (
              <div className="absolute bottom-4 left-4 right-4 bg-black/60 text-white text-center py-3 rounded-lg text-sm">
                {getInstruction()}
              </div>
            )}

          </div>

          <canvas ref={canvasRef} className="hidden" />

          {/* Progress Bar */}

          <div className="mt-5">

            <div className="flex justify-between text-sm mb-2">

              <span className="font-medium">
                Capture Progress
              </span>

              <span className="text-indigo-600 font-semibold">
                {samples.length}/{REQUIRED_SAMPLES}
              </span>

            </div>

            <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">

              <div
                className="h-full bg-indigo-600 rounded-full transition-all duration-300"
                style={{ width: `${progress}%` }}
              />

            </div>

          </div>

          {/* Camera Controls */}

          <div className="flex gap-3 mt-6">

            {!cameraActive ? (
              <button
                type="button"
                disabled={!consent || submitting || starting}
                onClick={startCamera}
                className="flex-1 flex items-center justify-center gap-2 bg-indigo-600 text-white py-3 px-4 rounded-xl hover:bg-indigo-700 disabled:opacity-50"
              >
                <Camera size={19} />

                {starting ? "Starting..." : "Start Camera"}
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={captureSamples}
                  disabled={capturing || submitting}
                  className="flex-1 flex items-center justify-center gap-2 bg-indigo-600 text-white py-3 px-4 rounded-xl disabled:opacity-50"
                >
                  <ScanFace size={19} />

                  {capturing
                    ? "Capturing..."
                    : "Capture Samples"}
                </button>

                <button
                  type="button"
                  onClick={stopCamera}
                  className="px-4 py-3 rounded-xl bg-red-50 text-red-600"
                >
                  Stop
                </button>
              </>
            )}

            <button
              type="button"
              onClick={resetSamples}
              disabled={submitting}
              title="Reset samples"
              className="border border-slate-200 rounded-xl px-4 py-3 hover:bg-slate-50"
            >
              <RotateCcw size={19} />
            </button>

          </div>

          {/* Submit Button */}

          <button
            type="submit"
            disabled={
              samples.length !== REQUIRED_SAMPLES ||
              submitting ||
              capturing ||
              !consent
            }
            className="mt-4 w-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white py-3.5 rounded-xl flex items-center justify-center gap-2 font-medium transition"
          >
            {submitting ? (
              <>
                <LoaderCircle
                  size={20}
                  className="animate-spin"
                />
                Processing...
              </>
            ) : (
              <>
                <Save size={20} />

                {isReEnrollment
                  ? "Update Facial Data"
                  : "Register Student"}
              </>
            )}
          </button>

        </div>

      </form>

    </div>
  );
}