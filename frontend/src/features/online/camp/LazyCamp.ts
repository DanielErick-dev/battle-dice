import dynamic from "next/dynamic";

// WebGL only exists in the browser, so the camp is never server-rendered.
export const LazyCamp = dynamic(() => import("./CampScene"), { ssr: false });
