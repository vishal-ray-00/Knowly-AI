import { z } from "zod";

export const questionSchema = z.object({
    question: z
        .string()
        .trim()
        .min(3, "Question is too short")
        .max(500, "Question is too long (max 500 characters)"),
});