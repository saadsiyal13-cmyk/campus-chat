import express from "express";
import http from "http";
import { Server } from "socket.io";
import mongoose from "mongoose";
import cors from "cors";
import dotenv from "dotenv";

import authRoutes from "./routes/auth.js";

dotenv.config();
const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "*" },
});

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use("/api/auth", authRoutes);

app.get("/", (req, res) => {
  res.send("Server is running ✅");
});

app.get("/check-env", (req, res) => {
  res.json({
    mongo: process.env.MONGO_URI,
    jwt: process.env.JWT_SECRET,
    port: process.env.PORT
  });
});

// MongoDB Connection
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log("✅ MongoDB connected"))
  .catch(err => console.log("❌ MongoDB error:", err));

// Socket.io for real-time chat
io.on("connection", (socket) => {
  console.log("⚡ New user connected:", socket.id);

  socket.on("send_message", (data) => {
    io.emit("receive_message", data); // broadcast to everyone
  });

  socket.on("disconnect", () => {
    console.log("🚪 User disconnected:", socket.id);
  });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));

let onlineUsers = {}; // { userId: socketId }

io.on("connection", (socket) => {
  console.log("⚡ New user connected:", socket.id);

  // join channel or private room
  socket.on("join_channel", ({ channel }) => {
    socket.join(channel);
    console.log(`${socket.id} joined ${channel}`);
  });

  socket.on("join_private", ({ room }) => {
    socket.join(room);
    console.log(`${socket.id} joined private room: ${room}`);
  });

  // handle sending messages
  socket.on("send_message", ({ content, room, sender }) => {
    const data = { content, sender, timestamp: new Date() };
    io.to(room).emit("receive_message", data);
  });

  // track online users
  socket.on("user_online", ({ userId }) => {
    onlineUsers[userId] = socket.id;
    io.emit("online_users", Object.keys(onlineUsers)); // broadcast to all
  });

  socket.on("disconnect", () => {
    // remove user from online list
    for (const [id, sId] of Object.entries(onlineUsers)) {
      if (sId === socket.id) delete onlineUsers[id];
    }
    io.emit("online_users", Object.keys(onlineUsers));
    console.log("🚪 User disconnected:", socket.id);
  });
});
