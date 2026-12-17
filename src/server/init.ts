import { initialize } from './database.js';
const db = initialize(process.env.F76_DB_PATH ?? 'data/simulator.sqlite');
db.close();
console.log('Database initialized.');
