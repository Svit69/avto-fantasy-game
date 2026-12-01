for (const name of ["planner", "delivery", "scheduler", "dispatcher", "admin", "directory", "storage", "access", "http"]) await import(`./player-video-${name}-self-test.js`);
await import("./player-video-history-self-test.js");
await import("./player-video-history-process-self-test.js");
