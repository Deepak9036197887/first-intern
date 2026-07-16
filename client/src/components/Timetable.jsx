export default function Timetable({ submissions }) {
  if (!submissions || submissions.length === 0) {
    return (
      <p className="text-gray-400 text-sm text-center py-8">
        No submissions yet. Upload your first project!
      </p>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-gray-200">
            <th className="text-left py-3 px-4 font-semibold text-gray-600">Week</th>
            <th className="text-left py-3 px-4 font-semibold text-gray-600">Assignment</th>
            <th className="text-left py-3 px-4 font-semibold text-gray-600">Deadline</th>
            <th className="text-left py-3 px-4 font-semibold text-gray-600">Submitted At</th>
            <th className="text-left py-3 px-4 font-semibold text-gray-600">Status</th>
          </tr>
        </thead>
        <tbody>
          {submissions.map((sub, i) => {
            const isOnTime = sub.status === "On Time";
            const isPending = sub.status === "Pending Review";
            const rowBg = isOnTime
              ? "bg-green-50"
              : isPending
              ? "bg-gray-50"
              : "bg-red-50";

            return (
              <tr key={i} className={`${rowBg} border-b border-gray-100`}>
                <td className="py-3 px-4 font-medium">Week {sub.weekNumber}</td>
                <td className="py-3 px-4">{sub.assignmentId?.title || "N/A"}</td>
                <td className="py-3 px-4 text-gray-500">
                  {sub.assignmentId?.deadline
                    ? new Date(sub.assignmentId.deadline).toLocaleDateString()
                    : "—"}
                </td>
                <td className="py-3 px-4 text-gray-500">
                  {new Date(sub.submittedAt).toLocaleString()}
                </td>
                <td className="py-3 px-4">
                  <span
                    className={
                      isOnTime
                        ? "badge-success"
                        : isPending
                        ? "badge-warning"
                        : "badge-danger"
                    }
                  >
                    {sub.status}
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
