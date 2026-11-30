import "dotenv/config";

const mode = process.argv[2];
const apiKey = process.env.LLM_API_KEY || process.env.OPENROUTER_API_KEY;
const headers = { Authorization: `Bearer ${apiKey}` };

const get = async (path) => {
    const response = await fetch(`https://openrouter.ai/api/v1${path}`, { headers });
    if (!response.ok) {
        console.log(response.status, await response.text());
        process.exit(1);
    }
    return (await response.json()).data;
};

if (mode === "models") {
    const models = await get("/models");
    models
        .filter((model) => model.id.endsWith(":free"))
        .filter((model) => {
            const output = model.architecture?.output_modalities ?? [];
            return output.length === 1 && output[0] === "text";
        })
        .sort((a, b) => (b.context_length ?? 0) - (a.context_length ?? 0))
        .forEach((model) => console.log(`${model.id}  (context ${model.context_length})`));
} else if (mode === "quota") {
    const info = await get("/key");
    console.log(info?.free_model_daily_requests ?? info);
} else {
    console.log("Usage: node scripts/openrouter-info.js models | quota");
}