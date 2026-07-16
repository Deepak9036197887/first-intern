import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ReferenceLine, ResponsiveContainer, Cell,
} from "recharts";

export default function SubmissionChart({ submissions }) {
  if (!submissions || submissions.length === 0) {
    return (
      <p className="text-gray-400 text-sm text-center py-8">
        No data yet — submit your projects to see your progress chart.
      </p>
    );
  }

  const data = submissions.map((sub) => {
    const deadline = sub.assignmentId?.deadline
      ? new Date(sub.assignmentId.deadline)
      : null;
    const submitted = new Date(sub.submittedAt);

    const diffDays = deadline
      ? Math.round((submitted - deadline) / (1000 * 60 * 60 * 24))
      : 0;

    return {
      name: `Week ${sub.weekNumber}`,
      daysFromDeadline: diffDays,
      status: sub.status,
    };
  });

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      const val = payload[0].value;
      return (
        <div className="bg-white border border-gray-200 rounded-lg p-3 shadow-sm text-sm">
          <p className="font-medium">{label}</p>
          <p className={val > 0 ? "text-red-600" : "text-green-600"}>
            {val > 0 ? `${val} day(s) late` : `${Math.abs(val)} day(s) early`}
          </p>
        </div>
      );
    }
    return null;
  };

  return (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
        <XAxis dataKey="name" tick={{ fontSize: 12 }} />
        <YAxis
          tick={{ fontSize: 12 }}
          label={{ value: "Days vs Deadline", angle: -90, position: "insideLeft", fontSize: 11 }}
        />
        <Tooltip content={<CustomTooltip />} />
        <ReferenceLine y={0} stroke="#6366f1" strokeDasharray="4 4" label={{ value: "Deadline", fontSize: 11 }} />
        <Bar dataKey="daysFromDeadline" radius={[4, 4, 0, 0]}>
          {data.map((entry, index) => (
            <Cell
              key={index}
              fill={entry.daysFromDeadline <= 0 ? "#22c55e" : "#ef4444"}
            />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
