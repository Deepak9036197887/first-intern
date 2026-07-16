import { useState, useEffect, useRef } from "react";
import { io } from "socket.io-client";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";

let socket;

export default function ChatBox({ internId }) {
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [roomId, setRoomId] = useState("");
  const [adminId, setAdminId] = useState("");
  const [loading, setLoading] = useState(true);
  const bottomRef = useRef(null);

  useEffect(() => {
    socket = io("/", { transports: ["websocket"] });

    async function fetchMessages() {
      try {
        const { data } = await api.get(`/messages/${internId}`);
        setMessages(data.messages || []);
        setRoomId(data.roomId);
        setAdminId(data.adminId);
        socket.emit("join_room", data.roomId);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }

    fetchMessages();

    socket.on("receive_message", (msg) => {
      setMessages((prev) => [...prev, msg]);
    });

    return () => {
      socket.disconnect();
    };
  }, [internId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = async () => {
    if (!input.trim()) return;

    const isIntern = user.role === "intern";
    const receiverId = isIntern ? adminId : internId;
    const type = isIntern ? "question" : "reply";

    try {
      const { data } = await api.post("/messages", {
        receiverId,
        content: input,
        type,
        roomId,
      });

      socket.emit("send_message", { ...data, room: roomId });
      setMessages((prev) => [...prev, data]);
      setInput("");
    } catch (err) {
      console.error("Message send failed", err);
    }
  };

  if (loading) return <div className="text-gray-400 text-sm p-4">Loading chat...</div>;

  return (
    <div className="flex flex-col h-96">
      <div className="flex-1 overflow-y-auto space-y-3 p-4 bg-gray-50 rounded-lg">
        {messages.length === 0 && (
          <p className="text-center text-gray-400 text-sm mt-8">
            No messages yet. Ask your admin a question!
          </p>
        )}
        {messages.map((msg, i) => {
          const isMine = msg.senderId?._id === user.id || msg.senderId === user.id;
          return (
            <div key={i} className={`flex ${isMine ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-xs lg:max-w-md px-4 py-2 rounded-2xl text-sm ${
                isMine
                  ? "bg-indigo-600 text-white rounded-br-sm"
                  : "bg-white border border-gray-200 text-gray-800 rounded-bl-sm"
              }`}>
                <p className={`text-xs mb-1 font-medium ${isMine ? "text-indigo-200" : "text-gray-400"}`}>
                  {msg.senderId?.name || (isMine ? user.name : "Admin")}
                </p>
                <p>{msg.content}</p>
                <p className={`text-xs mt-1 ${isMine ? "text-indigo-200" : "text-gray-400"}`}>
                  {new Date(msg.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                </p>
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      <div className="flex gap-2 mt-3">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && sendMessage()}
          className="input-field flex-1"
          placeholder={user.role === "intern" ? "Ask your admin a question..." : "Reply to intern..."}
        />
        <button onClick={sendMessage} className="btn-primary px-5">Send</button>
      </div>
    </div>
  );
}
