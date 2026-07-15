import { SorobanRpc, Contract } from "@stellar/stellar-sdk";
import dotenv from "dotenv";
dotenv.config();

const rpcUrl = process.env.STELLAR_RPC_URL ?? "https://soroban-testnet.stellar.org";
export const server = new SorobanRpc.Server(rpcUrl, { allowHttp: true });
export const network = process.env.STELLAR_NETWORK ?? "testnet";

export function paymentContract(): Contract {
  const addr = process.env.CONTRACT_PAYMENT;
  if (!addr) throw new Error("CONTRACT_PAYMENT not configured");
  return new Contract(addr);
}
