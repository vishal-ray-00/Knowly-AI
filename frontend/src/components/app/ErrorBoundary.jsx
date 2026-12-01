import { Component } from "react";

export default class ErrorBoundary extends Component {
    state = { failed: false };

    static getDerivedStateFromError() {
        return { failed: true };
    }

    componentDidCatch(error, info) {
        console.error("UI error:", error, info.componentStack);
    }

    render() {
        if (!this.state.failed) return this.props.children;

        return (
            <div className="grid h-full place-items-center p-8 text-center">
                <div className="max-w-sm">
                    <h3 className="font-serif text-2xl">Something went wrong</h3>
                    <p className="mt-2 text-muted">
                        This part of the page crashed. Your documents and chats are
                        safe.
                    </p>
                    <button
                        onClick={() => this.setState({ failed: false })}
                        className="mt-5 rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-white"
                    >
                        Try again
                    </button>
                </div>
            </div>
        );
    }
}