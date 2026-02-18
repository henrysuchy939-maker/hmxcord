const express = require("express");
const app = express();
const http = require("http").createServer(app);
const io = require("socket.io")(http);

app.use(express.static("public"));

// --- Text Chat ---
io.on("connection", socket => {
  console.log("User connected:", socket.id);

  // Text Chat
  socket.on("chat", msg => {
    io.emit("chat", msg);
  });

  // --- Voice Chat ---
  socket.on("voice-join", room => {
    socket.join(room);

    if (!io.sockets.adapter.rooms.get(room)) io.sockets.adapter.rooms.set(room, new Set());
    const users = Array.from(io.sockets.adapter.rooms.get(room) || []);
    io.to(room).emit("voice-users", users);
  });

  socket.on("voice-leave", room => {
    socket.leave(room);
    const users = Array.from(io.sockets.adapter.rooms.get(room) || []);
    io.to(room).emit("voice-users", users);
  });

  socket.on("voice-offer", data => {
    io.to(data.to).emit("voice-offer", { from: socket.id, offer: data.offer });
  });

  socket.on("voice-answer", data => {
    io.to(data.to).emit("voice-answer", { from: socket.id, answer: data.answer });
  });

  socket.on("voice-ice", data => {
    io.to(data.to).emit("voice-ice", { from: socket.id, ice: data.ice });
  });

  socket.on("disconnect", () => {
    console.log("User disconnected:", socket.id);
  });
});

const PORT = process.env.PORT || 3000;
http.listen(PORT, () => console.log("HmxCord running on port", PORT));
