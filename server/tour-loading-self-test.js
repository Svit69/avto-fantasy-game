for (const name of ["calendar", "policy", "transition", "startup"]) await import(`./tour-loading-${name}-self-test.js`);
await import("./startup-roster-reuse-self-test.js");
await import("./startup-roster-concurrency-self-test.js");
