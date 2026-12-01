for (const file of ["policy", "storage", "report", "admin", "http", "prizes"]) await import(`./competition-${file}-self-test.js`);
