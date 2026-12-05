const [email, password, mode] = process.argv.slice(2);
const BASE = process.env.API_URL || "http://localhost:5000/api";

if (!email || !password) {
    console.log("Usage: node scripts/test-limits.js <email> <password> [lockout]");
    process.exit(1);
}

const check = (label, ok) => console.log(`${ok ? "PASS" : "FAIL"}  ${label}`);

const call = async (path, { method = "GET", token, body } = {}) => {
    const response = await fetch(`${BASE}${path}`, {
        method,
        headers: {
            ...(body && { "Content-Type": "application/json" }),
            ...(token && { Authorization: `Bearer ${token}` }),
        },
        body: body ? JSON.stringify(body) : undefined,
    });

    let json = null;
    try {
        json = await response.json();
    } catch {
        // not JSON
    }
    return { status: response.status, headers: response.headers, json };
};

const burst = async (count, request) => {
    const results = [];
    for (let i = 0; i < count; i++) results.push(await request());
    return results;
};

// 1. A real login (successful logins are not counted by the login limiter)
const login = await call("/auth/login", { method: "POST", body: { email, password } });
if (login.status !== 200) {
    console.log("Login failed:", login.json?.message);
    process.exit(1);
}
const token = login.json.token;
check("responses carry the standard RateLimit headers", Boolean(login.headers.get("ratelimit")));

// 2. Chat burst: a 2-character question fails validation, so this spends no OpenRouter quota
const fakeId = "000000000000000000000000";
const chat = await burst(7, () =>
    call(`/documents/${fakeId}/chat`, { method: "POST", token, body: { question: "hi" } })
);
console.log("chat statuses:", chat.map((r) => r.status).join(" "));
check(
    "chat: six requests pass through (400), the seventh is blocked (429)",
    chat.slice(0, 6).every((r) => r.status === 400) && chat[6].status === 429
);
check(
    "the blocked response has a friendly message, a code and Retry-After",
    chat[6].json?.code === "RATE_LIMITED" &&
        Boolean(chat[6].json?.message) &&
        Boolean(chat[6].headers.get("retry-after"))
);
console.log("   message:", chat[6].json?.message);

// 3. Upload burst: no file attached, so nothing is processed
const upload = await burst(7, () => call("/documents/upload", { method: "POST", token }));
console.log("upload statuses:", upload.map((r) => r.status).join(" "));
check(
    "upload: six requests pass (400), the seventh is blocked (429)",
    upload.slice(0, 6).every((r) => r.status === 400) && upload[6].status === 429
);

// 4. The usage endpoint
const usage = await call("/usage/chat", { token });
check(
    "usage endpoint reports used, limit, remaining and resetsAt",
    usage.status === 200 && ["used", "limit", "remaining", "resetsAt"].every((k) => k in (usage.json?.usage ?? {}))
);
console.log("   usage:", JSON.stringify(usage.json?.usage));

// 5. Brute force. This locks sign-in on this IP for 15 minutes, so it only runs on request.
if (mode === "lockout") {
    const attempts = await burst(11, () =>
        call("/auth/login", { method: "POST", body: { email, password: "definitely-wrong" } })
    );
    console.log("login statuses:", attempts.map((r) => r.status).join(" "));
    check(
        "login: ten wrong passwords answer 401, the eleventh is blocked (429)",
        attempts.slice(0, 10).every((r) => r.status === 401) && attempts[10].status === 429
    );
    console.log("   message:", attempts[10].json?.message);
    console.log("\nSign-in is now locked for this IP. Restart the backend to clear it.");
}