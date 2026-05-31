"use client";

import { useState } from "react";
import toast from "react-hot-toast";

export default function DeleteConfirmModal({
  roomId,
  roomOwnerEmail,
  onClose,
  onDeleted,
}) {
  const [loading, setLoading] = useState(false);

  const handleDelete = async () => {
    try {
      setLoading(true);

      // ✅ FIX: ownerEmail sent as a QUERY PARAM, not in the body.
      // HTTP DELETE body is unreliable — many servers/proxies silently strip it.
      const url = `http://localhost:5000/api/rooms/${roomId}?ownerEmail=${encodeURIComponent(
        roomOwnerEmail
      )}`;

      const res = await fetch(url, {
        method: "DELETE",
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || "Failed to delete room");
      }

      toast.success("Room deleted successfully!");
      onDeleted();
    } catch (error) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    // BACKDROP
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm"
      onClick={onClose}
    >
      {/* MODAL BOX — stop click propagating to backdrop */}
      <div
        className="bg-[#1a1c1e] border border-[#333537] rounded-3xl p-8 w-full max-w-md mx-4 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* ICON */}
        <div className="flex items-center justify-center w-16 h-16 rounded-full bg-red-500/10 border border-red-500/30 mx-auto mb-6">
          <span className="text-3xl">🗑️</span>
        </div>

        {/* TITLE */}
        <h2 className="text-2xl font-bold text-white text-center mb-3">
          Delete Room
        </h2>

        {/* MESSAGE */}
        <p className="text-gray-400 text-center mb-8 leading-relaxed">
          Are you sure you want to delete this room? This action{" "}
          <span className="text-red-400 font-semibold">cannot be undone</span>{" "}
          and all related bookings will also be removed.
        </p>

        {/* BUTTONS */}
        <div className="flex gap-4">
          {/* CANCEL */}
          <button
            onClick={onClose}
            disabled={loading}
            className="flex-1 bg-[#2a2d30] hover:bg-[#33363a] text-white font-semibold py-3 rounded-xl transition disabled:opacity-50"
          >
            Cancel
          </button>

          {/* CONFIRM DELETE */}
          <button
            onClick={handleDelete}
            disabled={loading}
            className="flex-1 bg-red-500 hover:bg-red-400 text-white font-bold py-3 rounded-xl transition disabled:opacity-50"
          >
            {loading ? "Deleting..." : "Yes, Delete"}
          </button>
        </div>
      </div>
    </div>
  );
}