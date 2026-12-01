import { createContext } from "react";

export const CitationContext = createContext({
    sources: [],
    streaming: false,
    active: null,
    toggle: () => {},
    idFor: () => "",
});