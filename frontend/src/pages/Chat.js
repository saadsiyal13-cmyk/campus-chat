import { useState, useEffect } from "react";
import { io } from "socket.io-client";

const socket = io("http://localhost:5000");

export default function Chat() {
  const userId = localStorage.getItem("userId"); // get automatically
  const [channels] = useState(["general", "studies", "confession"]);
  const [currentRoom, setCurrentRoom] = useState("general");
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);
  const [onlineUsers, setOnlineUsers] = useState([]);

  useEffect(() => {
    if (!userId) return;

    socket.emit("user_online", { userId });
    socket.emit("join_channel", { channel: currentRoom });

    socket.on("receive_message", (data) => setMessages((prev) => [...prev, data]));
    socket.on("online_users", (users) => setOnlineUsers(users));

    return () => {
      socket.off("receive_message");
      socket.off("online_users");
    };
  }, [currentRoom, userId]);

  const sendMessage = () => {
    if (!message.trim()) return;
    socket.emit("send_message", { content: message, room: currentRoom, sender: userId });
    setMessage("");
  };

  const switchRoom = (room) => {
    setCurrentRoom(room);
    socket.emit("join_channel", { channel: room });
    setMessages([]);
  };

  return (
    <div style={{ display: "flex", height: "100vh" }}>
      <div style={{ width: "250px", borderRight: "1px solid #ccc", padding: "10px" }}>
        <h3>Channels</h3>
        {channels.map((c) => (
          <div key={c} onClick={() => switchRoom(c)} style={{ cursor: "pointer", padding: "5px" }}>#{c}</div>
        ))}
        <h3>Online Users</h3>
        {onlineUsers.filter(u => u !== userId).map((u) => (
          <div key={u} style={{ cursor: "pointer", padding: "5px" }} onClick={() => {
            const privateRoom = [userId, u].sort().join("_");
            setCurrentRoom(privateRoom);
            socket.emit("join_private", { room: privateRoom });
            setMessages([]);u          }}>
            {u}
          </div>
        ))}
      </div>

      <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
        <div style={{ flex: 1, overflowY: "scroll", padding: "10px" }}>
          {messages.map((m, i) => (
            <div key={i}><b>{m.sender}: </b>{m.content}</div>
          ))}
        </div>
        <div style={{ display: "flex", padding: "10px" }}>
          <input
            style={{ flex: 1, padding: "10px" }}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && sendMessage()}
          />
          <button onClick={sendMessage} style={{ padding: "10px" }}>Send</button>
        </div>
      </div>
    </div>
  );
}
 