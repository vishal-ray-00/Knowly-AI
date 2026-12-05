import express from "express";
import cors from "cors";
import { apiLimiter } from "./middleware/limits.middleware.js";
import { errorHandler } from "./middleware/error.middleware.js";
import authRoutes from "./routes/auth.routes.js";
import documentRoutes from "./routes/document.routes.js";
import usageRoutes from "./routes/usage.routes.js";

const app = express();
app.use(cors({ origin: process.env.CLIENT_URL }));
app.use(express.json());
 

const trustProxyHops = Number.parseInt(process.env.TRUST_PROXY, 10);
if(trustProxyHops > 0) {
    app.set("trust proxy", trustProxyHops);
} else if(process.env.NODE_ENV === "production") {
    console.warn("TRUST_PROXY is not set: behind a proxy, all visitors would share one rate limit.");
}

app.use(cors({ origin: process.env.CLIENT_URL }));
app.use("api", apiLimiter);
app.use(express.json());

app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
});

//Routes
app.use("/api/documents", documentRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/usage", usageRoutes);

app.use(errorHandler);

export default app;