import React, { useEffect, useState } from "react";

const CursorHint = ({ text }) => {
  const [pos, setPos] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const moveHandler = (e) => {
      setPos({ x: e.clientX, y: e.clientY });
    };
    window.addEventListener("mousemove", moveHandler);
    return () => window.removeEventListener("mousemove", moveHandler);
  }, []);

  if (!text) return null;

  return (
    <div
      style={{
        position: "fixed",
        left: pos.x + 15, // desloca um pouco pro lado do cursor
        top: pos.y + 15,
        pointerEvents: "none",
        background: "rgba(0,0,0,0.7)",
        color: "white",
        padding: "4px 8px",
        borderRadius: "6px",
        fontSize: "14px",
        zIndex: 10000,
        whiteSpace: "nowrap",
      }}
    >
      {text}
    </div>
  );
};

export default CursorHint;
