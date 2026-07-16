import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api from "../api/axios";
import Navbar from "../components/Navbar";
import ChatBox from "../components/ChatBox";
import SubmissionChart from "../components/SubmissionChart";
import FeedbackBox from "../components/FeedbackBox";
import Timetable from "../components/Timetable";

export default function InternDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [feedbacks, setFeedbacks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [feedbackResponse, setFeedbackResponse] = useState({});
  const [respondingTo, setRespondingTo] = useState(null);

  useEffect(() => {
    async function fetchData() {
      try {
        const [internRes, feedbackRes] = await Promise.all([
          api.get(`/admin/intern/${id}`),
          api.get(`/feedback/intern/${id}`),
        ]);
        setData(internRes.data);
        setFeedbacks(feedbackRes.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [id]);

  const handleDownload = async (submissionId, fileName) => {
    try {
      const response = await api.get(`/admin/intern/${id}/file/${submissionId}`, {
        responseType: "blob",
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", fileName);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      alert("Download failed");
    }
  };

  const handleFeedbackResponse = async (feedbackId) => {
    try {
      await api.put(`/feedback/${feedbackId}/response`, {
        response: feedbackResponse[feedbackId],
      });
      alert("Response saved!");
      setRespondingTo(null);
    } catch (err) {
      alert("Failed to save response");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-gray-400">Loading intern details...</p>
      </div>
    );
  }

  const { intern, submissions, weekNumber } = data;

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <div className="max-w-4xl mx-auto px-4 py-8 space-y-8">
        {/* Back + Header */}
        <div>
          <button
            onClick={() => navigate("/admin")}
            className="text-indigo-600 hover:underline text-sm mb-4 inline-block"
          >
            ← Back to Dashboard
          </button>
          <div className="card">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 text-xl font-bold">
                {intern.name[0]}
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-800">{intern.name}</h1>
                <p className="text-gray-500 text-sm">{intern.email}</p>
                <div className="flex gap-2 mt-1">
                  <span className="badge-warning">{intern.domain}</span>
                  <span className="badge-success">Week {weekNumber}</span>
                </div>
              </div>
            </div>
            <div className="mt-4 pt-4 border-t border-gray-100 text-sm text-gray-500">
              Registered: {new Date(intern.createdAt).toLocaleDateString()} ·
              Total Submissions: {submissions.length}
            </div>
          </div>
        </div>

        {/* Submitted Files */}
        <div className="card">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">📁 Submitted Projects</h2>
          {submissions.length === 0 ? (
            <p className="text-gray-400 text-sm">No submissions yet.</p>
          ) : (
            <div className="space-y-3">
              {submissions.map((sub) => (
                <div
                  key={sub._id}
                  className="flex items-center justify-between bg-gray-50 rounded-lg p-4 border border-gray-100"
                >
                  <div>
                    <p className="font-medium text-gray-800">
                      Week {sub.weekNumber} — {sub.fileName}
                    </p>
                    <p className="text-xs text-gray-400 mt-0.5">
                      Submitted: {new Date(sub.submittedAt).toLocaleString()}
                    </p>
                    {sub.adminFeedback && (
                      <p className="text-xs text-indigo-600 mt-1">
                        Your feedback: {sub.adminFeedback}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-3">
                    <span
                      className={
                        sub.status === "On Time"
                          ? "badge-success"
                          : sub.status === "Late"
                          ? "badge-danger"
                          : "badge-warning"
                      }
                    >
                      {sub.status}
                    </span>
                    <button
                      onClick={() => handleDownload(sub._id, sub.fileName)}
                      className="btn-secondary text-xs py-1.5 px-3"
                    >
                      ⬇ Download
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Timetable */}
        <div className="card">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">📅 Submission Timetable</h2>
          <Timetable submissions={submissions} />
        </div>

        {/* Chat */}
        <div className="card">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">💬 Chat with Intern</h2>
          <ChatBox internId={intern._id} />
        </div>

        {/* Chart */}
        <div className="card">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">📊 Submission Timeline</h2>
          <SubmissionChart submissions={submissions} />
        </div>

        {/* Intern Feedback */}
        <div className="card">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">📝 Intern Feedback</h2>
          {feedbacks.filter((f) => f.type === "intern").length === 0 ? (
            <p className="text-gray-400 text-sm">No feedback from this intern yet.</p>
          ) : (
            <div className="space-y-4">
              {feedbacks
                .filter((f) => f.type === "intern")
                .map((fb) => (
                  <div key={fb._id} className="bg-gray-50 rounded-lg p-4 border border-gray-100">
                    <p className="text-gray-700">{fb.content}</p>
                    <p className="text-xs text-gray-400 mt-1">
                      {new Date(fb.createdAt).toLocaleString()}
                    </p>
                    {fb.response && (
                      <div className="mt-2 bg-indigo-50 rounded p-3">
                        <p className="text-xs text-indigo-600 font-medium">Your response:</p>
                        <p className="text-sm text-indigo-700">{fb.response}</p>
                      </div>
                    )}
                    {!fb.response && (
                      <div className="mt-3">
                        {respondingTo === fb._id ? (
                          <div className="flex gap-2">
                            <input
                              className="input-field flex-1 text-sm"
                              placeholder="Write your response..."
                              value={feedbackResponse[fb._id] || ""}
                              onChange={(e) =>
                                setFeedbackResponse({ ...feedbackResponse, [fb._id]: e.target.value })
                              }
                            />
                            <button
                              onClick={() => handleFeedbackResponse(fb._id)}
                              className="btn-primary text-sm py-1.5 px-4"
                            >
                              Send
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => setRespondingTo(fb._id)}
                            className="text-indigo-600 text-sm hover:underline"
                          >
                            Reply →
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                ))}
            </div>
          )}

          <div className="mt-6 border-t border-gray-100 pt-4">
            <h3 className="text-sm font-semibold text-gray-700 mb-3">Send feedback to this intern</h3>
            <FeedbackBox receiverId={intern._id} label="Write feedback for this intern..." />
          </div>
        </div>
      </div>
    </div>
  );
}
