import { rateLimit, ipKeyGenerator } from "express-rate-limit";
import { LIMITS } from "../config/limits.config.js";

const formatWait = (seconds) => {
    if (seconds < 90) return `${seconds} seconds`;
    const minutes = Math.ceil(seconds / 60);
    if (minutes < 90) return `${minutes} minutes`;
    return `${Math.ceil(minutes / 60)} hours`;
};

// Every limiter gets its own key prefix, so two limiters never count the same request twice
const createLimiter = ({
    name,
    windowMs,
    limit,
    message,
    by = "ip",
    skipSuccessfulRequests = false,
    skip,
}) =>
    rateLimit({
        windowMs,
        limit,
        standardHeaders: "draft-7",
        legacyHeaders: false,
        skipSuccessfulRequests,
        skip,
        keyGenerator: (req) => {
            const who =
                by === "user" && req.user
                    ? String(req.user._id)
                    : ipKeyGenerator(req.ip || "0.0.0.0");
            return `${name}:${who}`;
        },
        handler: (req, res, _next, options) => {
            const resetTime = req.rateLimit?.resetTime?.getTime() ?? Date.now() + windowMs;
            const seconds = Math.max(1, Math.ceil((resetTime - Date.now()) / 1000));

            res.set("Retry-After", String(seconds));
            res.status(options.statusCode).json({
                success: false,
                code: "RATE_LIMITED",
                message: `${message} Try again in ${formatWait(seconds)}.`,
                retryAfter: seconds,
            });
        },
    });

export const apiLimiter = createLimiter({
    name: "api",
    ...LIMITS.api,
    message: "Too many requests.",
    skip: (req) => req.path === "/health",
});

export const loginLimiter = createLimiter({
    name: "login",
    ...LIMITS.login,
    message: "Too many failed sign-in attempts.",
    skipSuccessfulRequests: true,
});

export const registerLimiter = createLimiter({
    name: "register",
    ...LIMITS.register,
    message: "Too many accounts were created from this network.",
});

// The two below must run after `protect`, because they count per user
export const uploadLimiter = createLimiter({
    name: "upload",
    ...LIMITS.upload,
    by: "user",
    message: "You're uploading too quickly.",
});

export const chatLimiter = createLimiter({
    name: "chat",
    ...LIMITS.chatBurst,
    by: "user",
    message: "You're asking too quickly.",
});