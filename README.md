🛣️ Road Issue Detection API

An AI-powered FastAPI service that detects different types of road issues from images using a deep learning model.

🚀 Features
Detects road problems from uploaded images
Returns predicted class + confidence score
Supports multiple issue categories
Image preprocessing with aspect-ratio preservation
REST API built with FastAPI
Automatic model loading on startup
CORS enabled for frontend integration
🧠 Detected Classes
🚗 Illegal Parking Issues
🚧 Broken Road Sign Issues
⚠️ Mixed Issues
🛣️ Damaged Road Issues
🕳️ Pothole Issues
🧰 Tech Stack
FastAPI
TensorFlow / Keras
NumPy
Pillow (PIL)
Uvicorn
📁 Project Structure
Road-Issue-Detection/
│
├── main.py              # FastAPI application
├── road.keras           # Trained AI model
├── requirements.txt
└── README.md
⚙️ Installation
1. Clone repository
git clone https://github.com/SaniaSalahuddin/Road-Issue-Detection-Ai-Model.git
cd Road-Issue-Detection-Ai-Model
2. Create virtual environment
python -m venv venv
3. Activate environment

Windows:

venv\Scripts\activate

Mac/Linux:

source venv/bin/activate
4. Install dependencies
pip install -r requirements.txt
▶️ Run the API
uvicorn main:app --reload --port 8000
🌐 API Endpoints
🟢 Health Check
GET /health

Response:

{
  "status": "running",
  "model_loaded": true,
  "time": "2026-05-09 12:00:00"
}
🔍 Predict Road Issue
POST /predict

Form Data:

file → image file

Response:

{
  "success": true,
  "class": "Pothole Issues",
  "confidence": 0.93,
  "confidence_percentage": 93.0,
  "all_probabilities": [0.01, 0.02, 0.03, 0.93, 0.01],
  "time": "2026-05-09 12:00:00"
}
ℹ️ Model Info
GET /info
🏠 Root
GET /
🧠 Model Details
Input Size: 224 x 224
Framework: TensorFlow / Keras
Output: Softmax classification
Preprocessing:
RGB conversion
Auto contrast enhancement
Aspect-ratio preserving resize (letterbox)
Normalization (0–1 scaling)
⚠️ Notes
Do NOT upload venv/ or large cache files to GitHub
Keep model file (.keras) optimized in size
Use .gitignore properly
Ensure TensorFlow version compatibility when loading model
🧪 Example cURL Request
curl -X POST "http://localhost:8000/predict" \
-F "file=@road.jpg"
📌 Author

AI-based Road Issue Detection System 🚀
Built with FastAPI + Deep Learning
