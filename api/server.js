// Vercel entry point: the same server, handed over without opening a port.
import { serve } from '../server/index.js';
process.env.DB_FILE ??= '/tmp/duel.db'; process.env.TRUST_PROXY ??= '1';
const { server } = await serve({ port: null });
export default server;
