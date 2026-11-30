import "dotenv/config";
import mongoose from "mongoose";
import connectDB from "../src/db/database.js";
import Document from "../src/models/document.model.js";
import Chunk from "../src/models/chunk.model.js";
import { searchChunks } from "../src/services/search.service.js";

// 1. Write 6 or more questions that THIS document answers.
//    Use your own words (don't copy sentences from the PDF), cover different
//    pages, and include one or two vague-but-valid questions.
const ON_TOPIC = [
    "What is SDLC Model?",
    "What are the phases of SDLC?",
    "How does SDLC help in software development?",
    "What are the advantages of using SDLC?",
    "What are the disadvantages of using SDLC?",
];

// 2. Questions that have nothing to do with the document
const OFF_TOPIC = [
    "What is the capital of France?",
    "How do I bake sourdough bread?",
    "Who won the football world cup in 2018?",
    "What is the boiling point of water?",
    "How do I change a flat tire on a bicycle?",
    "Recommend a good movie to watch tonight.",
];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

await connectDB();

const finish = async () => {
    await mongoose.disconnect();
    process.exit(0);
};

const doc = await Document.findOne({ status: "ready" }).sort({ createdAt: -1 });
if (!doc) {
    console.log("Upload a document first.");
    await finish();
}

console.log(
    `Document: "${doc.title}" (${doc.pageCount} pages, ${doc.chunkCount} passages)\n`
);

// "peek" shows random passages to help you write questions
if (process.argv[2] === "peek") {
    const samples = await Chunk.aggregate([
        { $match: { document: doc._id } },
        { $sample: { size: 6 } },
        { $project: { _id: 0, text: 1, pageNumber: 1 } },
    ]);
    samples.forEach((sample) =>
        console.log(
            `p.${sample.pageNumber}: ${sample.text.replace(/\s+/g, " ").slice(0, 140)}...\n`
        )
    );
    await finish();
}

if (ON_TOPIC.some((question) => question.startsWith("Replace"))) {
    console.log("Edit ON_TOPIC in the script first. Run with `peek` for ideas.");
    await finish();
}

const measure = async (questions) => {
    const rows = [];

    for (const question of questions) {
        const results = await searchChunks({
            userId: doc.user,
            documentId: doc._id,
            question,
        });
        const scores = results.map((result) => result.score);
        const top = scores[0] ?? 0;

        rows.push({ question, top });
        console.log(
            `${top.toFixed(3)}  [${scores.map((s) => s.toFixed(3)).join(", ")}]  ${question.slice(0, 55)}`
        );
        await sleep(300);
    }

    return rows;
};

console.log("ON-TOPIC (top score, then all 4 scores)");
const on = await measure(ON_TOPIC);

console.log("\nOFF-TOPIC");
const off = await measure(OFF_TOPIC);

const onMin = Math.min(...on.map((row) => row.top));
const onAvg = on.reduce((sum, row) => sum + row.top, 0) / on.length;
const offMax = Math.max(...off.map((row) => row.top));
const offAvg = off.reduce((sum, row) => sum + row.top, 0) / off.length;

console.log("\nSUMMARY");
console.log(`on-topic  lowest ${onMin.toFixed(3)} | average ${onAvg.toFixed(3)}`);
console.log(`off-topic highest ${offMax.toFixed(3)} | average ${offAvg.toFixed(3)}`);

if (onMin > offMax) {
    const suggested = offMax + (onMin - offMax) * 0.33;
    console.log(`Gap found: ${(onMin - offMax).toFixed(3)}`);
    console.log(`Suggested SEARCH_MIN_SCORE: ${suggested.toFixed(3)}`);
} else {
    console.log("No clear gap. Don't use a threshold; rely on the prompt instead.");
}

await finish();