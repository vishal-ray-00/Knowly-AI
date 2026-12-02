export default function Bubble({ side = "ai", delay = 0, children }) {
    const user = side === "user";
    return (
        <div
            className={`rise max-w-[82%] rounded-[26px] px-5 py-3.5 text-[15px] leading-snug sm:text-lg ${
                user
                    ? "self-start bg-tint-100 text-bubble-ink"
                    : "self-end bg-white text-ink shadow-[0_10px_30px_rgba(30,70,170,0.12)]"
            }`}
            style={{ animationDelay: `${delay}ms` }}
        >
            {children}
        </div>
    );
}