import Usage from "../models/usage.model.js";
import { LIMITS } from "../config/limits.config.js";

const DAY_MS = 24 * 60 * 60 * 1000;

const utcDay = (date) => date.toISOString().slice(0, 10);

export const nextUtcMidnight = (now = new Date()) =>
    new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1));

// Adds 1 to the counter only while it is below the limit, in ONE atomic operation.
// If two requests race for the last slot, exactly one of them wins.
const tryConsume = async (key, limit, expiresAt, attempt = 1) => {
    try {
        const doc = await Usage.findOneAndUpdate(
            { key, count: { $lt: limit } },
            { $inc: { count: 1 }, $setOnInsert: { expiresAt } },
            { upsert: true, returnDocument: "after" }
        );
        return { ok: true, count: doc.count };
    } catch (error) {
        if (error.code !== 11000) throw error;

        // A full counter makes the upsert try to insert a duplicate key.
        // The same error also happens when two first requests race to create it.
        const existing = await Usage.findOne({ key }).select("count").lean();
        if (existing && existing.count < limit && attempt < 3) {
            return tryConsume(key, limit, expiresAt, attempt + 1);
        }
        return { ok: false, count: existing?.count ?? limit };
    }
};

// Takes one question from the user's daily allowance and from the app-wide budget.
// `scope` lets tests use their own counters instead of the real ones.
export const consumeChatBudget = async (
    userId,
    {
        scope = "chat",
        userLimit = LIMITS.chatPerUserDaily,
        globalLimit = LIMITS.chatGlobalDaily,
    } = {}
) => {
    const now = new Date();
    const resetsAt = nextUtcMidnight(now);
    const expiresAt = new Date(resetsAt.getTime() + DAY_MS);
    const day = utcDay(now);

    const userKey = `${scope}:user:${userId}:${day}`;
    const globalKey = `${scope}:global:${day}`;

    const user = await tryConsume(userKey, userLimit, expiresAt);
    if (!user.ok) return { ok: false, reason: "user", limit: userLimit, resetsAt };

    const global = await tryConsume(globalKey, globalLimit, expiresAt);
    if (!global.ok) {
        // The app-wide budget refused it, so give the user their slot back
        await Usage.updateOne({ key: userKey }, { $inc: { count: -1 } }).catch(() => {});
        return { ok: false, reason: "global", limit: userLimit, resetsAt };
    }

    return {
        ok: true,
        remaining: userLimit - user.count,
        limit: userLimit,
        resetsAt,
    };
};

export const getChatUsage = async (
    userId,
    { scope = "chat", userLimit = LIMITS.chatPerUserDaily } = {}
) => {
    const now = new Date();
    const doc = await Usage.findOne({ key: `${scope}:user:${userId}:${utcDay(now)}` })
        .select("count")
        .lean();

    const used = doc?.count ?? 0;
    return {
        used,
        limit: userLimit,
        remaining: Math.max(0, userLimit - used),
        resetsAt: nextUtcMidnight(now),
    };
};