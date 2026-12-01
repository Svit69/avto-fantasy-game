for (const file of ["policy", "storage", "report", "admin", "http", "prizes", "scope"]) await import(`./competition-${file}-self-test.js`);
