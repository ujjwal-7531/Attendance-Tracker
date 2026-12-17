import cv2

# Initialize webcam
camera = cv2.VideoCapture(0)

# Check whether the camera opened successfully
if not camera.isOpened():
    print("Unable to access webcam")
    exit()

try:
    while True:
        # Capture a single frame
        success, frame = camera.read()

        if not success:
            print("Unable to capture frame")
            break

        # Display the frame
        cv2.imshow("Attendance Tracker", frame)

        # Exit when 'q' is pressed
        if cv2.waitKey(1) & 0xFF == ord('q'):
            break

finally:
    camera.release()
    cv2.destroyAllWindows()