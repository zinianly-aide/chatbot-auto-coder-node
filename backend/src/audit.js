import fs from "fs";
import path from "path";
import config from "./config.js";

const auditDir = path.join(config.dataDir, "_audit");
if (!fs.existsSync(auditDir)) fs.mkdirSync(auditDir, { recursive: true });

export function recordAudit(type, payload) {
  const entry = {
    ts: new Date().toISOString(),
    type,
    payload
  };
  const file = path.join(auditDir, `${new Date().toISOString().slice(0,10)}.log`);
  fs.appendFileSync(file, JSON.stringify(entry) + "\n");
}
