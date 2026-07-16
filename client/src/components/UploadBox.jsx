import { useState } from "react";
import api from "../api/axios";

export default function UploadBox({ assignments, weekNumber, onUploadSuccess }) {
  const [file, setFile] = useState(null);
  const [selectedAssignment, setSelectedAssignment] = useState("");
  const [progress, setProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  const currentAssignment = assignments.find(
    (a) => a._id === selectedAssignment || a.weekNumber === weekNumber
  );

  const handleUpload = async () => {
    if (!file) return setError("Please select a file");
    if (!selectedAssignment) return setError("Please select an assignment");

    setError("");
    setUploading(true);
    setProgress(0);

    const formData = new FormData();
    formData.append("file", file);
    formData.append("assignmentId", selectedAssignment);
    formData.append("weekNumber", currentAssignment?.weekNumber || weekNumber);

    try {
      const { data } = await api.post("/submissions", formData, {
        headers: { "Content-Type": "multipart/form-data" },
        onUploadProgress: (e) => {
          setProgress(Math.round((e.loaded * 100) / e.total));
        },
      });
      setResult(data.submission);
      setFile(null);
      onUploadSuccess?.();
    } catch (err) {
      setError(err.response?.data?.message || "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Select Assignment</label>
        <select
          value={selectedAssignment}
          onChange={(e) => setSelectedAssignment(e.target.value)}
          className="input-field"
        >
          <option value="">-- Select Week Assignment --</option>
          {assignments.map((a) => (
            <option key={a._id} value={a._id}>
              Week {a.weekNumber}: {a.title} (Due: {new Date(a.deadline).toLocaleDateString()})
            </option>
          ))}
        </select>
      </div>

      <div
        className="border-2 border-dashed border-indigo-200 rounded-xl p-8 text-center cursor-pointer hover:border-indigo-400 transition"
        onDrop={(e) => { e.preventDefault(); setFile(e.dataTransfer.files[0]); }}
        onDragOver={(e) => e.preventDefault()}
        onClick={() => document.getElementById("fileInput").click()}
      >
        <input
          id="fileInput"
          type="file"
          className="hidden"
          accept=".zip,.rar,.tar,.gz,.pdf,.js,.ts,.json"
          onChange={(e) => setFile(e.target.files[0])}
        />
        {file ? (
          <div>
            <p className="text-indigo-600 font-medium">📁 {file.name}</p>
            <p className="text-gray-400 text-sm mt-1">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
          </div>
        ) : (
          <div>
            <p className="text-4xl mb-2">📤</p>
            <p className="text-gray-500 font-medium">Drag & drop your project here</p>
            <p className="text-gray-400 text-sm mt-1">or click to browse (.zip, .pdf, .js, etc.)</p>
          </div>
        )}
      </div>

      {error && <p className="text-red-500 text-sm">{error}</p>}

      {uploading && (
        <div>
          <div className="flex justify-between text-sm text-gray-600 mb-1">
            <span>Uploading...</span>
            <span>{progress}%</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className="bg-indigo-600 h-2 rounded-full transition-all"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}

      {result && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
          <p className="text-green-700 font-medium">✅ Project submitted successfully!</p>
          <p className="text-green-600 text-sm mt-1">
            Submitted at: {new Date(result.submittedAt).toLocaleString()}
          </p>
          <span className={`mt-2 ${result.status === "On Time" ? "badge-success" : "badge-danger"}`}>
            {result.status}
          </span>
        </div>
      )}

      <button
        onClick={handleUpload}
        disabled={uploading || !file}
        className="btn-primary w-full"
      >
        {uploading ? `Uploading ${progress}%...` : "Submit Project"}
      </button>
    </div>
  );
}
