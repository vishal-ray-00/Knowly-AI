// Matches [1] or [12], but not "[1](link)" or a "[1]: definition" line
const MARKER = /\[(\d{1,2})\](?![(:])/g;

// Turns [1] into a markdown link that MessageBubble renders as a citation chip
export const linkCitations = (text) =>
    text.replace(MARKER, (_, number) => `[${number}](#cite-${number})`);

// The passage numbers the answer actually cites: sorted, without duplicates,
// ignoring numbers that have no matching passage
export const citedNumbers = (text, sourceCount) => {
    const found = new Set();

    for (const match of text.matchAll(MARKER)) {
        const number = Number(match[1]);
        if (number >= 1 && number <= sourceCount) found.add(number);
    }

    return [...found].sort((a, b) => a - b);
};