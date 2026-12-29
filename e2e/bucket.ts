import { createServer } from "node:http";
import { e2eBucketPort } from "./env";

export async function startBucket() {
  const objects = new Map<string, Buffer>();
  const server = createServer(async (req, res) => {
    const key = new URL(req.url ?? "/", "http://bucket").pathname;
    if (key === "/") {
      res.end(JSON.stringify([...objects.keys()]));
    } else if (req.method === "PUT") {
      const parts: Buffer[] = [];
      for await (const part of req) parts.push(part as Buffer);
      objects.set(key, Buffer.concat(parts));
      res.end();
    } else if (req.method === "DELETE") {
      objects.delete(key);
      res.writeHead(204).end();
    } else if (objects.has(key)) {
      res.end(objects.get(key));
    } else {
      res.writeHead(404).end("<Error><Code>NoSuchKey</Code></Error>");
    }
  });
  await new Promise<void>((resolve, reject) => server.once("error", reject).listen(e2eBucketPort, resolve));
  return () => new Promise<void>((resolve) => {
    server.close(() => resolve());
    server.closeAllConnections();
  });
}
