class RecognitionTracker:

    def __init__(self, required_frames=5):

        self.required_frames = required_frames
        self.current_student_id = None
        self.frame_count = 0

    def update(self, student_id):

        if student_id is None:
            self.reset()
            return False

        if student_id == self.current_student_id:

            self.frame_count = min(
                self.frame_count + 1,
                self.required_frames
            )

        else:

            self.current_student_id = student_id
            self.frame_count = 1

        return self.frame_count >= self.required_frames

    def reset(self):

        self.current_student_id = None
        self.frame_count = 0