import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

export default function FloatingCta() {
    const { user } = useAuth();
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        const updateVisibility = () => {
            const y = window.scrollY;
            const nearBottom =
                y + window.innerHeight >
                document.documentElement.scrollHeight - 500;
            setVisible(y > 700 && !nearBottom);
        };
        const frame = window.requestAnimationFrame(updateVisibility);
        window.addEventListener("scroll", updateVisibility, { passive: true });
        return () => {
            window.cancelAnimationFrame(frame);
            window.removeEventListener("scroll", updateVisibility);
        };
    }, []);

    return (
        <Link
            to={user ? "/app" : "/signup"}
            tabIndex={visible ? 0 : -1}
            aria-hidden={!visible}
            className={`fixed bottom-5 left-1/2 z-40 flex -translate-x-1/2 items-center gap-3 rounded-full bg-white/90 py-2 pl-2 pr-6 text-lg font-medium shadow-[0_12px_40px_rgba(30,70,170,0.25)] backdrop-blur-md transition-all duration-300 hover:scale-[1.03] ${
                visible
                    ? "translate-y-0 opacity-100"
                    : "pointer-events-none translate-y-6 opacity-0"
            }`}
        >
            <span className="orb h-11 w-11 sm:h-12 sm:w-12" />
            {user ? "Open Knowly" : "Try Knowly"}
        </Link>
    );
}