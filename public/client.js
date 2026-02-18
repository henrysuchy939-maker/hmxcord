const socket = io();
const messages = document.getElementById("messages");

function send() {
  const input = document.getElementById("msg");
  if (!input.value) return;
  socket.emit("chat", input.value);
  input.value = "";
}

socket.on("chat", msg => {
  const div = document.createElement("div");
  div.className = "msg";
  div.textContent = msg;
  messages.appendChild(div);
  messages.scrollTop = messages.scrollHeight;
});

// ----------------------
// Voice Chat
// ----------------------
let localStream;
let peers = {};
let currentVoice = null;

async function joinVoice(room) {
  if (currentVoice) leaveVoice();
  currentVoice = room;
  localStream = await navigator.mediaDevices.getUserMedia({ audio:true });
  socket.emit("voice-join", room);
}

function leaveVoice() {
  if (!currentVoice) return;
  socket.emit("voice-leave", currentVoice);
  currentVoice = null;
  if(localStream) localStream.getTracks().forEach(t=>t.stop());
  for(const id in peers) peers[id].close();
  peers = {};
}

// Update Voice Users
socket.on("voice-users", users => {
  const box = document.getElementById("voiceUsers");
  box.innerHTML = users.map(u=>"🟢 "+u).join("<br>");
});

// WebRTC Signaling
socket.on("voice-offer", async ({from, offer}) => {
  const pc = createPeer(from);
  await pc.setRemoteDescription(offer);
  const answer = await pc.createAnswer();
  await pc.setLocalDescription(answer);
  socket.emit("voice-answer", { to: from, answer });
});

socket.on("voice-answer", async ({from, answer}) => {
  await peers[from].setRemoteDescription(answer);
});

socket.on("voice-ice", ({from, ice}) => {
  peers[from]?.addIceCandidate(ice);
});

function createPeer(id) {
  const pc = new RTCPeerConnection();
  localStream.getTracks().forEach(track => pc.addTrack(track, localStream));
  pc.onicecandidate = e => {
    if(e.candidate) socket.emit("voice-ice", { to:id, ice:e.candidate });
  };
  pc.ontrack = e => {
    const audio = document.createElement("audio");
    audio.srcObject = e.streams[0];
    audio.autoplay = true;
  };
  peers[id] = p
