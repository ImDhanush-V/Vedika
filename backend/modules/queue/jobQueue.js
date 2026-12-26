/**
 * Micro-Module: Async Background Job Queue with Retries & Backoff
 * =============================================================================
 * Offloads non-blocking work (email dispatch, webhook retries, audit alerts)
 * from request handlers with bounded concurrency and exponential backoff.
 */
const queue = [];
let activeCount = 0;
const stats = { enqueued: 0, completed: 0, failed: 0, retried: 0, deadLetter: 0 };
const MAX_CONCURRENCY = Number(process.env.JOB_QUEUE_CONCURRENCY || 4);

const processNext = () => {
    while (activeCount < MAX_CONCURRENCY && queue.length > 0) {
        const job = queue.shift();
        activeCount += 1;

        Promise.resolve()
            .then(() => job.task())
            .then(() => {
                stats.completed += 1;
            })
            .catch((err) => {
                if (job.attempt < job.maxRetries) {
                    stats.retried += 1;
                    const delayMs = job.backoffMs * Math.pow(2, job.attempt);
                    setTimeout(() => {
                        queue.push({ ...job, attempt: job.attempt + 1 });
                        processNext();
                    }, delayMs);
                } else {
                    stats.failed += 1;
                    stats.deadLetter += 1;
                    console.error(JSON.stringify({
                        level: 'error',
                        event: 'job_dead_letter',
                        jobName: job.name,
                        attempts: job.attempt + 1,
                        error: err?.message || String(err),
                    }));
                }
            })
            .finally(() => {
                activeCount -= 1;
                processNext();
            });
    }
};

export const enqueueJob = (name, task, { maxRetries = 2, backoffMs = 500 } = {}) => {
    stats.enqueued += 1;
    queue.push({ name, task, attempt: 0, maxRetries, backoffMs });
    processNext();
};

export const getQueueStats = () => ({
    pending: queue.length,
    active: activeCount,
    ...stats,
});
