import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/signin");
  };

  return (
    <nav className="sticky top-0 z-10 flex items-center justify-between px-6 py-3 bg-white/70 backdrop-blur-md border-b border-black/5 shadow-[0_1px_2px_rgba(15,18,34,0.04)]">
      <div className="flex items-center gap-2.5">
        <span className="text-xl font-extrabold tracking-tight bg-gradient-to-br from-indigo-600 to-violet-500 bg-clip-text text-transparent">
          InternHub
        </span>
        {user?.role === "admin" && (
          <span className="text-[11px] font-semibold bg-violet-50 text-violet-700 px-2 py-0.5 rounded-full border border-violet-100">
            Admin
          </span>
        )}
      </div>
      <div className="flex items-center gap-4">
        <span className="text-sm text-gray-500">
          <span className="text-gray-700 font-medium">{user?.name}</span>
          {user?.domain && <span> · <span className="text-gray-400">{user?.domain}</span></span>}
        </span>
        <button onClick={handleLogout} className="btn-secondary text-sm py-1.5">
          Logout
        </button>
      </div>
    </nav>
  );
}