const API_URL = `${import.meta.env.VITE_API_URL}/api`;

// Turns a failed HTTP response into an Error with a safe message and a status
const toRequestError = async (response, hadToken) => {
    let message = "Request failed";
    try {
        message = (await response.json()).message || message;
    } catch {
        // not JSON: keep the default message
    }

    // Same cleanup as the axios interceptor
    if (response.status === 401 && hadToken) {
        localStorage.removeItem("token");
        window.dispatchEvent(new Event("auth:logout"));
    }

    return Object.assign(new Error(message), { status: response.status });
};

// One SSE message (the text between two blank lines) -> an event object
const dispatch = (raw, onEvent) => {
    const data = raw
        .split("\n")
        .filter((line) => line.startsWith("data:"))
        .map((line) => line.slice(5).trimStart())
        .join("\n");

    if (!data) return; // a comment such as ": keepalive"

    let event;
    try {
        event = JSON.parse(data);
    } catch {
        return; // ignore a malformed event
    }

    onEvent(event);
};

// Sends the question and calls onEvent for every event in the stream.
// Resolves when the stream ends. Throws on HTTP errors, network errors and aborts.
export const streamChat = async ({ documentId, question, signal, onEvent }) => {
    const token = localStorage.getItem("token");

    const response = await fetch(`${API_URL}/documents/${documentId}/chat`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Accept: "text/event-stream",
            ...(token && { Authorization: `Bearer ${token}` }),
        },
        body: JSON.stringify({ question }),
        signal,
    });

    if (!response.ok) throw await toRequestError(response, Boolean(token));
    if (!response.body) throw new Error("Streaming is not supported in this browser");

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";

    while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        // stream: true keeps half-received characters until the rest arrives
        buffer += decoder.decode(value, { stream: true });

        const parts = buffer.split("\n\n");
        buffer = parts.pop(); // the unfinished tail waits for the next chunk

        for (const part of parts) dispatch(part, onEvent);
    }

    buffer += decoder.decode();
    if (buffer.trim()) dispatch(buffer, onEvent);
};