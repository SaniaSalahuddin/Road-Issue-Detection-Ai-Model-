import  { useState, useEffect, useRef, useMemo } from "react";
import axios from "axios";
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Cell, Tooltip } from "recharts";

const API_ENDPOINT = "http://localhost:8000/predict";
const CLASS_NAMES = ['Illegal Parking Issues',
    'Broken Road Sign Issues',
    'Mixed Issues',
    'Damaged Road issues',
    'Pothole Issues'];

export default function RoadSenseApp() {
  const [theme, setTheme] = useState('dark');
  const [isDark, setIsDark] = useState(true);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [dragActive, setDragActive] = useState(false);
  const [apiStatus, setApiStatus] = useState('checking');
  const fileInputRef = useRef(null);

  // Theme Management
  useEffect(() => {
    const applyTheme = () => {
      let effectiveTheme = theme;
      if (theme === 'system') {
        effectiveTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
      }
      setIsDark(effectiveTheme === 'dark');
      document.documentElement.classList.toggle('dark', effectiveTheme === 'dark');
    };
    applyTheme();
  }, [theme]);

  // API Health Check
 useEffect(() => {
  const checkAPI = async () => {
    try {
      // Set a small timeout so the UI doesn't wait forever
      await axios.get("http://localhost:8000/health", { timeout: 3000 }); 
      setApiStatus('online');
    } catch (err) {
      setApiStatus('offline');
      console.error("API Connection Failed:", err.message);
    }
  };

  // Run immediately on mount
  checkAPI();

  // Poll every 10 seconds
  const interval = setInterval(checkAPI, 10000);

  // Clean up on unmount
  return () => clearInterval(interval);
}, []);

  // File Processing
  const processFile = (selectedFile) => {
    if (selectedFile && selectedFile.type.startsWith("image/")) {
      setFile(selectedFile);
      setPreview(URL.createObjectURL(selectedFile));
      setResult(null);
      setError(null);
    } else {
      setError("Please upload a valid image file.");
    }
  };

  const handleFileChange = (e) => processFile(e.target.files[0]);

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(e.type === "dragenter" || e.type === "dragover");
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const predict = async () => {
    if (!file) return;
    setLoading(true);
    setError(null);
    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await axios.post(API_ENDPOINT, formData, {
        headers: { "Content-Type": "multipart/form-data" },
        timeout: 15000,
      });
      setResult(res.data);
    } catch (err) {
      setError(err.response?.data?.detail || "Connection failed. Check if backend is running.");
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    if (preview) URL.revokeObjectURL(preview);
    setFile(null);
    setPreview(null);
    setResult(null);
    setError(null);
  };

  const chartData = useMemo(() => {
    if (!result?.all_probabilities) return [];
    return result.all_probabilities.map((prob, i) => ({
      name: CLASS_NAMES[i] || `Class ${i}`,
      value: parseFloat((prob * 100).toFixed(2)),
    }));
  }, [result]);

  return (
    <div className={isDark ? 'dark' : ''}>
      <style>{`
        :root {
          --bg-primary: #ffffff; --bg-secondary: #f5f7fb; --text-primary: #0d1117;
          --text-secondary: #57606a; --border-color: #d8dee4; --accent-color: #2563eb;
          --accent-gradient: linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%);
          --danger-color: #dc2626;
        }
        .dark {
          --bg-primary: #0d1117; --bg-secondary: #161b22; --bg-tertiary: #21262d;
          --text-primary: #f0f6fc; --text-secondary: #8b949e; --border-color: #30363d;
          --accent-color: #58a6ff; --accent-gradient: linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%);
        }
        body { background-color: var(--bg-primary); color: var(--text-primary); transition: 0.3s; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; margin: 0; }
        .app-container { min-height: 100vh; display: flex; flex-direction: column; }
        .header { background: var(--bg-primary); padding: 1.25rem 2rem; border-bottom: 1px solid var(--border-color); display: flex; justify-content: space-between; align-items: center; position: sticky; top: 0; z-index: 10; }
        .logo { font-weight: 800; font-size: 1.5rem; background: var(--accent-gradient); -webkit-background-clip: text; -webkit-text-fill-color: transparent; letter-spacing: -0.5px; }
        .main-content { max-width: 1200px; margin: 0 auto; width: 100%; padding: 2rem; box-sizing: border-box; display: flex; flex-direction: column; gap: 1.5rem; }
        
        .status-bar { display: flex; align-items: center; gap: 10px; padding: 10px 15px; border-radius: 8px; font-size: 0.85rem; border: 1px solid var(--border-color); width: fit-content; background: var(--bg-secondary); }
        .status-dot { width: 8px; height: 8px; border-radius: 50%; }
        .online { color: #059669; border-color: #05966933; }
        .online .status-dot { background: #059669; box-shadow: 0 0 8px #059669; }
        .offline { color: #dc2626; border-color: #dc262633; }
        .offline .status-dot { background: #dc2626; }

        .dashboard-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 2rem; }
        .card { background: var(--bg-secondary); border-radius: 16px; border: 1px solid var(--border-color); padding: 2rem; display: flex; flex-direction: column; }
        
        .upload-area { border: 2px dashed var(--border-color); border-radius: 12px; height: 300px; display: flex; flex-direction: column; align-items: center; justify-content: center; cursor: pointer; transition: 0.2s; margin-bottom: 1.5rem; overflow: hidden; position: relative; }
        .upload-area:hover, .drag-active { border-color: var(--accent-color); background: #3b82f611; }
        .preview-img { width: 100%; height: 100%; object-fit: cover; }
        
        .btn { padding: 0.8rem 1.5rem; border-radius: 10px; border: none; font-weight: 600; cursor: pointer; transition: 0.2s; display: flex; align-items: center; justify-content: center; gap: 8px; font-size: 0.95rem; }
        .btn-primary { background: var(--accent-gradient); color: white; width: 100%; box-shadow: 0 4px 12px rgba(37, 99, 235, 0.2); }
        .btn-primary:hover { transform: translateY(-1px); box-shadow: 0 6px 15px rgba(37, 99, 235, 0.3); }
        .btn-primary:disabled { opacity: 0.6; transform: none; }
        .btn-outline { background: transparent; border: 1px solid var(--border-color); color: var(--text-primary); margin-top: 10px; width: 100%; }
        .btn-outline:hover { background: var(--bg-tertiary); }
        
        .result-badge { display: inline-block; padding: 4px 12px; border-radius: 20px; background: var(--accent-color); color: white; font-size: 0.75rem; margin-bottom: 8px; font-weight: 700; text-transform: uppercase; }
        .confidence-text { font-size: 2.8rem; font-weight: 800; margin: 10px 0; letter-spacing: -1px; }
        .chart-container { margin-top: 1.5rem; height: 300px; width: 100%; }

        @media (max-width: 900px) { .dashboard-grid { grid-template-columns: 1fr; } }
      `}</style>

      <div className="app-container">
        <header className="header">
          <div className="logo">🚧 ROADSENSE </div>
          <button className="btn btn-outline" style={{ width: 'auto', margin: 0 }} onClick={() => setTheme(isDark ? 'light' : 'dark')}>
            {isDark ? '☀️ LIGHT MODE' : '🌙 DARK MODE'}
          </button>
        </header>

        <main className="main-content">
          <div className={`status-bar ${apiStatus}`}>
            <div className="status-dot"></div>
            SYSTEM STATUS: {apiStatus.toUpperCase()}
          </div>

          <div className="dashboard-grid">
            {/* Input Card */}
            <div className="card">
              <h3 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span>📸</span> Analysis Input
              </h3>
              <div 
                className={`upload-area ${dragActive ? 'drag-active' : ''}`}
                onDragEnter={handleDrag}
                onDragOver={handleDrag}
                onDragLeave={handleDrag}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current.click()}
              >
                {preview ? (
                  <img src={preview} alt="Preview" className="preview-img" />
                ) : (
                  <div style={{ textAlign: 'center', color: 'var(--text-secondary)' }}>
                    <div style={{ fontSize: '3rem', marginBottom: '10px' }}>📤</div>
                    <p style={{ fontWeight: 600, margin: 0 }}>Drag & Drop Image</p>
                    <p style={{ fontSize: '0.85rem', marginTop: '5px' }}>or click to browse local files</p>
                  </div>
                )}
              </div>
              <input type="file" ref={fileInputRef} hidden onChange={handleFileChange} accept="image/*" />
              
              <button className="btn btn-primary" onClick={predict} disabled={loading || !file}>
                {loading ? "PROCESSING NEURAL NETWORK..." : "⚡ RUN AI DIAGNOSTIC"}
              </button>
              
              {file && <button className="btn btn-outline" onClick={handleReset}>CLEAR SESSION</button>}
              
              {error && (
                <div style={{ color: 'var(--danger-color)', marginTop: '1rem', padding: '10px', borderRadius: '8px', background: '#dc262611', fontSize: '0.9rem', border: '1px solid #dc262633' }}>
                  <strong>Error:</strong> {error}
                </div>
              )}
            </div>

            {/* Results Card */}
            <div className="card">
              <h3 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span>📊</span> Diagnostic Report
              </h3>
              
              {result ? (
                <div>
                  <div className="result-badge">PRIMARY DETECTION</div>
                  <h2 style={{ fontSize: '1.8rem', margin: '5px 0' }}>{result.class}</h2>
                  <div className="confidence-text">
                    {result.confidence_percentage}<span style={{ fontSize: '1.2rem', opacity: 0.6, marginLeft: '5px' }}>% CONFIDENCE</span>
                  </div>
                  
                  <div className="chart-container">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData} layout="vertical" margin={{ left: 30, right: 30 }}>
                        <XAxis type="number" hide />
                        <YAxis 
                          dataKey="name" 
                          type="category" 
                          tick={{ fill: 'var(--text-secondary)', fontSize: 11, fontWeight: 600 }} 
                          width={100}
                          axisLine={false}
                          tickLine={false}
                        />
                        <Tooltip 
                          cursor={{ fill: '#3b82f611' }} 
                          contentStyle={{ 
                            background: 'var(--bg-tertiary)', 
                            border: '1px solid var(--border-color)', 
                            borderRadius: '12px',
                            color: 'var(--text-primary)',
                            fontSize: '0.9rem'
                          }} 
                        />
                        <Bar dataKey="value" radius={[0, 5, 5, 0]} barSize={25}>
                          {chartData.map((entry, index) => (
                            <Cell 
                              key={`cell-${index}`} 
                              fill={entry.name === result.class ? "var(--accent-color)" : "var(--border-color)"} 
                            />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              ) : (
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)', textAlign: 'center' }}>
                  <div style={{ fontSize: '3rem', opacity: 0.2, marginBottom: '15px' }}>🔭</div>
                  <p style={{ margin: 0, fontWeight: 500 }}>Awaiting system input...</p>
                  <p style={{ fontSize: '0.85rem', opacity: 0.7 }}>Submit a road image for automated defect analysis</p>
                </div>
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}