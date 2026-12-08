export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs' && process.env.NEXT_PHASE !== 'phase-production-build' && process.env.ZF_LOCAL_SCHEDULE === 'true' && !process.env.VERCEL) {
    const { startLocalSync } = await import('./lib/zfrontier/scheduler');
    startLocalSync();
  }
}
