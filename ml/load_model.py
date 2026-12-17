from insightface.app import FaceAnalysis

# Initialize the pretrained model package
app = FaceAnalysis(
    name="buffalo_l",
    providers=["CPUExecutionProvider"],
    allowed_modules=["detection", "recognition"]
)

# Prepare models for inference
app.prepare(
    ctx_id=-1,
    det_size=(640, 640)
)

print("Model loaded successfully!")

print("Loaded models:", app.models.keys())