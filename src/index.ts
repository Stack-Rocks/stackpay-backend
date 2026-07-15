import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const app = express();
app.use(express.json());

app.get("/health", (_req, res) => res.json({ ok: true }));

app.get("/api/v1/requests/:id", async (req, res) => {
  const id = Number(req.params.id);
  const r = await prisma.paymentRequest.findUnique({ where: { id } });
  if (!r) return res.status(404).json({ error: "not found" });
  res.json(r);
});

app.get("/api/v1/accounts/:address/received", async (req, res) => {
  const addr = req.params.address;
  const total = await prisma.paymentRequest.aggregate({
    where: { payee: addr, status: "Paid" },
    _sum: { amount: true },
  });
  res.json({ received: total._sum.amount ?? "0" });
});

const http = createServer(app);
const io = new Server(http, { cors: { origin: "*" } });
const PORT = Number(process.env.PORT ?? 4000);
http.listen(PORT, () => console.log(`StackPay API on :${PORT}`));
