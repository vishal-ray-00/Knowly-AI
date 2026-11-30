import "dotenv/config";
import { streamAnswer } from "../src/services/llm.service.js";

if (process.argv[2] === "badkey") {
    process.env.LLM_API_KEY = "sk-or-v1-invalid";
    try {
        for await (const piece of streamAnswer([{ role: "user", content: "Hi" }])) {
            console.log("Unexpected piece:", piece);
        }
        console.log("Unexpected success");
    } catch (error) {
        console.log("status:", error.status);
        console.log("userMessage:", error.userMessage);
        console.log("original message:", error.message);
    }
    process.exit(0);
}

const messages = [
    {
        role: "system",
        content:
            "Answer ONLY from the provided context. If the answer is not in the context, say so.",
    },
    {
        role: "user",
        content:
            "Context:\n[Page 14] A deadlock occurs when two or more processes are blocked forever, each waiting for a resource held by another. The four necessary conditions are mutual exclusion, hold and wait, no preemption, and circular wait.\n\nQuestion: What are the conditions for deadlock?",
    },
];

console.log("--- Test 1: full streamed answer ---");
const startedAt = Date.now();
let firstPieceAfter = null;
let pieces = 0;

for await (const piece of streamAnswer(messages)) {
    if (firstPieceAfter === null) firstPieceAfter = Date.now() - startedAt;
    pieces++;
    process.stdout.write(piece);
}
console.log(
    `\n\nFirst piece after ${firstPieceAfter}ms, total ${Date.now() - startedAt}ms, ${pieces} pieces`
);

console.log("\n--- Test 2: cancel after 5 pieces ---");
const controller = new AbortController();
let count = 0;

for await (const piece of streamAnswer(messages, { signal: controller.signal })) {
    count++;
    process.stdout.write(piece);
    if (count === 5) controller.abort();
}
console.log(`\nLoop ended quietly after ${count} pieces (expect 5)`);

process.exit(0);