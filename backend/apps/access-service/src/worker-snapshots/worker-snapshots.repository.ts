import { Injectable } from '@nestjs/common';
import type { WorkerStatus } from '@app/contracts';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { WorkerSnapshot, WorkerSnapshotDocument } from './schemas/worker-snapshot.schema';

@Injectable()
export class WorkerSnapshotsRepository {
  constructor(
    @InjectModel(WorkerSnapshot.name)
    private readonly model: Model<WorkerSnapshotDocument>,
  ) {}

  findByWorkerId(workerId: string) {
    return this.model.findOne({ workerId }).exec();
  }

  findByCredentialNumber(credentialNumber: string) {
    return this.model.findOne({ credentialNumber }).exec();
  }

  // Create the snapshot if it doesn't exist, otherwise update it
  upsert(workerId: string, data: Partial<WorkerSnapshot>) {
    return this.model
      .findOneAndUpdate(
        { workerId },
        { $set: data },
        { upsert: true, new: true },
      )
      .exec();
  }

  findByWorkerIds(workerIds: string[]) {
    return this.model.find({ workerId: { $in: workerIds } }).exec();
  }

  async updateStatus(workerId: string, status: WorkerStatus, occurredAt: string) {
    await this.upsert(workerId, {});
    const statusEventAt = new Date(occurredAt);
    // Kafka can deliver status events from different topics in either order.
    await this.model
      .updateOne(
        {
          workerId,
          $or: [
            { statusEventAt: { $exists: false } },
            { statusEventAt: { $lt: statusEventAt } },
          ],
        },
        { $set: { status, statusEventAt } },
      )
      .exec();
  }
}
