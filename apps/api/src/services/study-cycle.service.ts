import {
  distributeCycleMinutes,
  type CreateStudyCycleInput,
  type StudyCycle,
  type UpdateStudyCycleInput,
} from '@sinapse/shared';
import { AppError } from '../domain/errors.js';
import type {
  StoredStudyCycleRecord,
  StudyCycleRepository,
  SubjectRepository,
} from '../repositories/contracts.js';

function mapCycle(record: StoredStudyCycleRecord): StudyCycle {
  const totalCycleMinutes = record.items.reduce((acc, item) => acc + item.plannedMinutes, 0);
  return {
    id: record.id,
    name: record.name,
    isActive: record.isActive,
    weeklyHoursTarget: record.weeklyHoursTarget,
    currentItemIndex: record.currentItemIndex,
    totalCycleMinutes,
    items: record.items.map((item) => ({
      id: item.id,
      subjectId: item.subjectId,
      subjectName: item.subjectName,
      subjectColor: item.subjectColor,
      orderIndex: item.orderIndex,
      plannedMinutes: item.plannedMinutes,
      completedCycles: item.completedCycles,
      weight: item.weight,
      priority: item.priority,
    })),
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}

export class StudyCycleService {
  constructor(
    private readonly cycleRepo: StudyCycleRepository,
    private readonly subjectRepo: SubjectRepository,
  ) {}

  async listCycles(userId: string): Promise<StudyCycle[]> {
    const cycles = await this.cycleRepo.listCycles(userId);
    return cycles.map(mapCycle);
  }

  async createCycle(userId: string, input: CreateStudyCycleInput): Promise<StudyCycle> {
    for (const item of input.items) {
      const subj = await this.subjectRepo.findSubjectById(userId, item.subjectId);
      if (!subj) {
        throw new AppError('Disciplina não encontrada para o ciclo.', 404, 'SUBJECT_NOT_FOUND');
      }
    }

    const computedMinutes = input.autoDistribute
      ? distributeCycleMinutes(input.items, input.weeklyHoursTarget)
      : input.items.map((item) => item.plannedMinutes ?? 60);

    const created = await this.cycleRepo.createCycle(userId, {
      ...input,
      computedMinutes,
    });
    return mapCycle(created);
  }

  async updateCycle(
    userId: string,
    cycleId: string,
    input: UpdateStudyCycleInput,
  ): Promise<StudyCycle> {
    const existing = await this.cycleRepo.findCycleById(userId, cycleId);
    if (!existing) {
      throw new AppError('Ciclo de estudos não encontrado.', 404, 'STUDY_CYCLE_NOT_FOUND');
    }

    if (input.items) {
      for (const item of input.items) {
        const subj = await this.subjectRepo.findSubjectById(userId, item.subjectId);
        if (!subj) {
          throw new AppError('Disciplina não encontrada para o ciclo.', 404, 'SUBJECT_NOT_FOUND');
        }
      }
    }

    const weeklyHours = input.weeklyHoursTarget ?? existing.weeklyHoursTarget;
    let computedMinutes: number[] | undefined;
    if (input.items) {
      computedMinutes =
        input.autoDistribute !== false
          ? distributeCycleMinutes(input.items, weeklyHours)
          : input.items.map((item) => item.plannedMinutes ?? 60);
    }

    const updated = await this.cycleRepo.updateCycle(userId, cycleId, {
      ...input,
      computedMinutes,
    });
    if (!updated) {
      throw new AppError('Ciclo de estudos não encontrado.', 404, 'STUDY_CYCLE_NOT_FOUND');
    }
    return mapCycle(updated);
  }

  async advanceCycle(
    userId: string,
    cycleId: string,
    targetIndex?: number,
  ): Promise<StudyCycle> {
    const updated = await this.cycleRepo.advanceCycle(userId, cycleId, targetIndex);
    if (!updated) {
      throw new AppError('Ciclo de estudos não encontrado.', 404, 'STUDY_CYCLE_NOT_FOUND');
    }
    return mapCycle(updated);
  }

  async deleteCycle(userId: string, cycleId: string): Promise<void> {
    const deleted = await this.cycleRepo.deleteCycle(userId, cycleId);
    if (!deleted) {
      throw new AppError('Ciclo de estudos não encontrado.', 404, 'STUDY_CYCLE_NOT_FOUND');
    }
  }
}
