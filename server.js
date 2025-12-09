import express from "express";
import http from "http";
import { WebSocketServer } from "ws";
import cors from "cors";

const app = express();
app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.send("Panic-Alerts WebSocket Server is running.");
});

const server = http.createServer(app);

const wss = new WebSocketServer({ server });

let clients = new Set();

wss.on("connection", (ws) => {
  clients.add(ws);

  broadcast({
    type: "status",
    onlineUsers: clients.size
  });

  ws.on("message", (msg) => {
    try {
      const data = JSON.parse(msg);
      handleMessage(data);
    } catch (err) {
      console.log("Erro ao processar mensagem:", err);
    }
  });

  ws.on("close", () => {
    clients.delete(ws);
    broadcast({
      type: "status",
      onlineUsers: clients.size
    });
  });
});

function broadcast(message) {
  const data = JSON.stringify(message);
  for (const client of clients) {
    if (client.readyState === 1) {
      client.send(data);
    }
  }
}

function handleMessage(data) {
  if (data.type === "panic") {
    broadcast({
      type: "panic",
      userId: data.userId,
      nameInitial: data.nameInitial,
      gender: data.gender,
      timestamp: Date.now()
    });
  }

  if (data.type === "cancel") {
    broadcast({
      type: "cancel",
      userId: data.userId
    });
  }
}

const PORT = process.env.PORT || 10000;
server.listen(PORT, () => {
  console.log("Servidor Panic-Alerts ativo na porta " + PORT);
});
