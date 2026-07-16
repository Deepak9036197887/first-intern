import { useState } from "react";
import api from "../api/axios";

export default function FeedbackBox({ receiverId = null, isGlobal = false, label = "Share your feedback" }) {
  const [content, setContent] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async () => {
    if (!content.trim()) return setError("Please write something before submitting");
    setLoading(true);
    setError("");
    try {
      await api.post("/feedback", { content, receiverId, isGlobal });
      setSubmitted(true);
      setContent("");
    } catch (err) {
      setError("Failed to submit feedback");
    } finally {
      setLoading(false);
    }
  };

  if (submitted) {
    return (
      <div className="bg-green-50 border border-green-200 rounded-lg p-4 text-center">
        <p className="text-green-700 font-medium">✅ Feedback submitted! Thank you.</p>
        <button
          onClick={() => setSubmitted(false)}
          className="text-green-600 text-sm mt-2 hover:underline"
        >
          Submit another
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <textarea
        rows={4}
        value={content}
        onChange={(e) => setContent(e.target.value)}
        className="input-field resize-none"
        placeholder={label}
      />
      {error && <p className="text-red-500 text-sm">{error}</p>}
      <button onClick={handleSubmit} disabled={loading} className="btn-primary">
        {loading ? "Submitting..." : "Submit Feedback"}
      </button>
    </div>
  );
}
