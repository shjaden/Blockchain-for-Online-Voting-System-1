const { Pool } = require('pg');

const pool = new Pool({
    host: 'localhost',
    port: 5432,
    user: 'postgres',
    password: '@balbatika123', 
    database: 'onlinevoting_system'
});

pool.connect()
    .then(() => console.log("Database connected"))
    .catch(err => console.error("DB connection error:", err));

module.exports = pool;