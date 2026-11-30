const [email, password, documentArg, question, stopAfter] = process.argv.slice(2);
const BASE_URL = process.env.API_URL || "http://localhost:5000";

if (!email || !password || !documentArg || !question) {
    console.log(
        'Usage: node scripts/test-chat-stream.js <email> <password> <documentId|latest> "<question>" [stopAfterTokens]'
    );
    process.exit(1);
}

const getJson = async (path, options) => {
    const response = await fetch(`${BASE_URL}/api${path}`, options);
    return { response, body: await response.json() };
};

const login = await getJson("/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
});
if (!login.response.ok) {
    console.log("Login failed:", login.body.message);
    process.exit(1);
}
const token = login.body.token;
const auth = { Authorization: `Bearer ${token}` };

let documentId = documentArg;
if (documentArg === "latest") {
    const list = await getJson("/documents", { headers: auth });
    documentId = list.body.documents.find((doc) => doc.status === "ready")?._id;
    if (!documentId) {
        console.log("No ready document found.");
        process.exit(1);
    }
}

const controller = new AbortController();
const startedAt = Date.now();

const response = await fetch(`${BASE_URL}/api/documents/${documentId}/chat`, {
    method: "POST",
    headers: { ...auth, "Content-Type": "application/json" },
    body: JSON.stringify({ question }),
    signal: controller.signal,
});

console.log(`HTTP ${response.status} | ${response.headers.get("content-type")}`);

if (!response.headers.get("content-type")?.includes("text/event-stream")) {
    console.log(await response.text());
    process.exit(0);
}

const decoder = new TextDecoder();
let buffer = "";
let tokens = 0;
let firstTokenAfter = null;

try {
    for await (const chunk of response.body) {
        buffer += decoder.decode(chunk, { stream: true });

        const parts = buffer.split("\n\n");
        buffer = parts.pop(); // keep the unfinished piece for the next round

        for (const part of parts) {
            if (!part.startsWith("data: ")) continue; // comments such as ": keepalive"

            const event = JSON.parse(part.slice(6));

            if (event.type === "token") {
                tokens++;
                firstTokenAfter ??= Date.now() - startedAt;
                process.stdout.write(event.text);

                if (stopAfter && tokens >= Number(stopAfter)) controller.abort();
            } else if (event.type === "done") {
                const { sources, status, id } = event.message;
                console.log(`\n\n[done] id=${id} status=${status}`);
                console.log(
                    `[sources] ${sources.length}: ` +
                        sources.map((s) => `p.${s.pageNumber} (${s.score.toFixed(3)})`).join(", ")
                );
            } else {
                console.log(`\n[${event.type}]`, event.message ?? "");
            }
        }
    }
} catch (error) {
    if (error.name !== "AbortError") throw error;
    console.log("\n[client aborted]");
}

console.log(
    `\n${tokens} token events | first after ${firstTokenAfter ?? "-"}ms | total ${Date.now() - startedAt}ms`
);
process.exit(0);