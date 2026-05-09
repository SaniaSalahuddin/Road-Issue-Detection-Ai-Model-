from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.middleware.cors import CORSMiddleware
import numpy as np
from PIL import Image
import io
from tensorflow import keras
import logging
from datetime import datetime

# ---------------- Logging ----------------
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# ---------------- App ----------------
app = FastAPI(
    title="Road Issue Detection API",
    description="AI system for detecting road problems",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------- Config ----------------
MODEL_PATH = "road.keras"
INPUT_SIZE = 224

CLASS_NAMES = [
    'Illegal Parking Issues',
    'Broken Road Sign Issues',
    'Mixed Issues',
    'Damaged Road issues',
    'Pothole Issues'
]

model = None

from keras.layers import Dense

class PatchedDense(Dense):
    def __init__(self, **kwargs):
        # Pop the key that's causing the crash
        kwargs.pop('quantization_config', None)
        super().__init__(**kwargs)

# Then load the model with the patch
def load_model():
    global model
    if model is None:
        model = keras.models.load_model(
            MODEL_PATH, 
            custom_objects={"Dense": PatchedDense}, 
            compile=False
        )
    return model


# ---------------- Preprocess ----------------
from PIL import ImageOps

def preprocess(image: Image.Image):
    if image.mode != "RGB":
        image = image.convert("RGB")
    
    
    image = ImageOps.autocontrast(image)
    
    # Resize keeping aspect ratio (Letterboxing)
    image.thumbnail((INPUT_SIZE, INPUT_SIZE), Image.LANCZOS)
    new_image = Image.new("RGB", (INPUT_SIZE, INPUT_SIZE), (0, 0, 0))
    new_image.paste(image, ((INPUT_SIZE - image.size[0]) // 2,
                          (INPUT_SIZE - image.size[1]) // 2))

    img = np.array(new_image, dtype=np.float32) / 255.0
    return np.expand_dims(img, axis=0)


# ---------------- Startup ----------------
@app.on_event("startup")
def startup():
    load_model()



@app.get("/health")
def health():
    return {
        "status": "running",
        "model_loaded": model is not None,
        "time": str(datetime.now())
    }


# ---------------- Predict (IMPORTANT) ----------------
@app.post("/predict")
async def predict(file: UploadFile = File(...)):

    if not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="Only images allowed")

    contents = await file.read()
    image = Image.open(io.BytesIO(contents))

    processed = preprocess(image)

    global model
    if model is None:
        model = load_model()

    prediction = model.predict(processed, verbose=0)[0]

    class_index = int(np.argmax(prediction))
    confidence = float(np.max(prediction))

    return {
        "success": True,
        "class": CLASS_NAMES[class_index],
        "confidence": round(confidence, 4),
        "confidence_percentage": round(confidence * 100, 2),
        "all_probabilities": prediction.tolist(),
        "time": str(datetime.now())
    }


# ---------------- Info ----------------
@app.get("/info")
def info():
    return {
        "model": "Road Issue Detector",
        "input_size": [INPUT_SIZE, INPUT_SIZE],
        "classes": CLASS_NAMES
    }


# ---------------- Root ----------------
@app.get("/")
def root():
    return {
        "message": "Road Issue Detection API Running",
        "docs": "/docs"
    }