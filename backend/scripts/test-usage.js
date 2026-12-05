import "dotenv/config";
import mongoose from "mongoose";
import connectDB from "../src/db/database.js";
import Usage from "../src/models/usage.model.js";
import { consumeChatBudget, getChatUsage } from "../src/services/usage.service.js";

const check = (label, ok) => console.log(`${ok ? "PASS" : "FAIL"}  ${label}`);

await connectDB();
await Usage.init();

const scope = `test-${Date.now()}`;
const options = { scope, userLimit: 2, globalLimit: 3 };
const userA = new mongoose.Types.ObjectId();
const userB = new mongoose.Types.ObjectId();

// Per-user limit
const a1 = await consumeChatBudget(userA, options);
const a2 = await consumeChatBudget(userA, options);
const a3 = await consumeChatBudget(userA, options);
check("user A: the first two questions are allowed", a1.ok && a2.ok);
check("remaining counts down (1, then 0)", a1.remaining === 1 && a2.remaining === 0);
check("user A: the third is refused because of the user limit", !a3.ok && a3.reason === "user");

// App-wide limit, and the refund
const b1 = await consumeChatBudget(userB, options); // app-wide total is now 3 of 3
const b2 = await consumeChatBudget(userB, options);
check("user B: first question allowed", b1.ok);
check("user B: second refused because of the app-wide budget", !b2.ok && b2.reason === "global");
const usageB = await getChatUsage(userB, options);
check(`user B's refused question was refunded (used = ${usageB.used}, expect 1)`, usageB.used === 1);

// Concurrency: the limit must never be exceeded
const racers = await Promise.all(
    Array.from({ length: 10 }, () =>
        consumeChatBudget(new mongoose.Types.ObjectId(), {
            scope: `${scope}-race`,
            userLimit: 5,
            globalLimit: 5,
        })
    )
);
const allowed = racers.filter((result) => result.ok).length;
check(`10 simultaneous questions, app-wide limit 5: ${allowed} allowed (expect exactly 5)`, allowed === 5);

// Housekeeping
const sample = await Usage.findOne({ key: new RegExp(`^${scope}:user:${userA}`) }).lean();
check("counters carry a future expiry date", sample?.expiresAt > new Date());
const indexes = (await Usage.listIndexes()).map((index) => index.name);
check(`the TTL index exists (${indexes.join(", ")})`, indexes.includes("expiresAt_1"));

await Usage.deleteMany({ key: new RegExp(`^${scope}`) });
await mongoose.disconnect();
process.exit(0);