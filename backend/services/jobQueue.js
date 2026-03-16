const { v4: uuidv4 } = require("uuid");

class JobQueue {
  constructor() {
    this.jobs = new Map();
    this.queue = [];
    this.processing = false;
  }

  addJob(type, payload, handler) {
    const jobId = uuidv4();
    const job = {
      id: jobId,
      type,
      payload,
      status: "queued",
      progress: 0,
      message: "Queued",
      error: null,
      result: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    this.jobs.set(jobId, job);
    this.queue.push({ jobId, handler });
    this.processNext();
    return job;
  }

  getJob(jobId) {
    return this.jobs.get(jobId) || null;
  }

  updateJob(jobId, updates) {
    const existing = this.jobs.get(jobId);
    if (!existing) {
      return;
    }

    this.jobs.set(jobId, {
      ...existing,
      ...updates,
      updatedAt: new Date().toISOString()
    });
  }

  async processNext() {
    if (this.processing) {
      return;
    }

    this.processing = true;

    while (this.queue.length > 0) {
      const queued = this.queue.shift();
      const job = this.jobs.get(queued.jobId);
      if (!job) {
        continue;
      }

      this.updateJob(job.id, {
        status: "processing",
        progress: 1,
        message: "Starting processing"
      });

      try {
        const result = await queued.handler({
          job,
          updateProgress: (progress, message) => {
            this.updateJob(job.id, {
              progress: Math.max(0, Math.min(100, Math.round(progress))),
              message: message || this.getJob(job.id)?.message
            });
          }
        });

        this.updateJob(job.id, {
          status: "completed",
          progress: 100,
          message: "Completed",
          result,
          completedAt: new Date().toISOString()
        });
      } catch (error) {
        this.updateJob(job.id, {
          status: "failed",
          message: "Failed",
          error: error.message || "Unknown error"
        });
      }
    }

    this.processing = false;
  }
}

const queue = new JobQueue();

module.exports = queue;

