import { server } from "./rpc.js";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const WINDOW = 1000;

async function lastLedger(): Promise<number> {
  const row = await prisma.cursor.findFirst({ where: { id: "indexer" } });
  return row?.ledger ?? Number(process.env.START_LEDGER ?? 0);
}
async function saveLedger(l: number) {
  await prisma.cursor.upsert({ where: { id: "indexer" }, create: { id: "indexer", ledger: l }, update: { ledger: l } });
}

export async function indexOnce() {
  const from = await lastLedger();
  const to = Math.min(from + WINDOW, (await server.getLatestLedger()).sequence);
  if (from >= to) return;
  const events = await server.getEvents({
    startLedger: from,
    endLedger: to,
    filters: [{ type: "contract", contractIds: [process.env.CONTRACT_PAYMENT!] }],
  });
  for (const ev of events.events) {
    // map ev to PaymentRequest upsert (see README "Indexer internals")
    console.log("event", ev.type, ev.id);
  }
  await saveLedger(to);
  console.log(`indexed ${from}..${to}`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  setInterval(indexOnce, 5000);
}
