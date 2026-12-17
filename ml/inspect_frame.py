import cv2
import numpy as np

camera = cv2.VideoCapture(0)

success, frame = camera.read()

camera.release()

if not success:
    raise RuntimeError("Failed to capture frame")

print("Frame type:", type(frame))
print("Frame shape:", frame.shape)
print("Frame dimensions:", frame.ndim)
print("Frame data type:", frame.dtype)
print("Total elements:", frame.size)
print("Minimum pixel value:", np.min(frame))
print("Maximum pixel value:", np.max(frame))
print("First pixel:", frame[0, 0])
print("First channel matrix:\n", frame[:, :, 0])