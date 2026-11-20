for (const file of ["queue", "body", "monitor", "worker", "vhl-alert", "client", "fetch-context", "catalog-pool", "market-season", "market-query", "market-coordinator", "http", "integration", "probe", "configuration", "entry"]) await import(`./operations-${file}-self-test.js`);
await import("./telegram-desktop-self-test.js");
await import("./startup-retry-self-test.js");
await import("./startup-storage-assets-self-test.js");
await import("./game-terminology-self-test.js");
