import type { PrismaClient } from '@prisma/client';
import type { TopicItem } from '@sinapse/shared';
import type { SubjectRepository } from '../contracts.js';

function mapTopic(raw: {
  id: string;
  subjectId: string;
  parentTopicId: string | null;
  title: string;
  orderIndex: number;
  isCompleted: boolean;
  completedAt: Date | null;
}): TopicItem {
  return {
    id: raw.id,
    subjectId: raw.subjectId,
    parentTopicId: raw.parentTopicId,
    title: raw.title,
    orderIndex: raw.orderIndex,
    isCompleted: raw.isCompleted,
    completedAt: raw.completedAt ? raw.completedAt.toISOString() : null,
  };
}

export function createPrismaSubjectRepository(prisma: PrismaClient): SubjectRepository {
  return {
    async listSubjects(userId) {
      return prisma.subject.findMany({
        where: { userId, isArchived: false },
        orderBy: [{ priority: 'desc' }, { createdAt: 'asc' }],
      });
    },

    async findSubjectById(userId, subjectId) {
      return prisma.subject.findFirst({
        where: { id: subjectId, userId },
      });
    },

    async findSubjectByName(userId, name) {
      return prisma.subject.findFirst({
        where: {
          userId,
          name: { equals: name.trim(), mode: 'insensitive' },
        },
      });
    },

    async createSubject(userId, input) {
      return prisma.subject.create({
        data: {
          userId,
          name: input.name.trim(),
          color: input.color,
          icon: input.icon,
          priority: input.priority,
          weight: input.weight,
        },
      });
    },

    async updateSubject(userId, subjectId, input) {
      const existing = await prisma.subject.findFirst({
        where: { id: subjectId, userId },
      });
      if (!existing) return null;

      return prisma.subject.update({
        where: { id: subjectId },
        data: {
          name: input.name !== undefined ? input.name.trim() : undefined,
          color: input.color,
          icon: input.icon,
          priority: input.priority,
          weight: input.weight,
          isArchived: input.isArchived,
        },
      });
    },

    async deleteSubject(userId, subjectId) {
      const res = await prisma.subject.deleteMany({
        where: { id: subjectId, userId },
      });
      return res.count > 0;
    },

    async listTopics(userId, subjectId) {
      return prisma.topic.findMany({
        where: { userId, ...(subjectId ? { subjectId } : {}) },
        orderBy: [{ orderIndex: 'asc' }, { createdAt: 'asc' }],
      });
    },

    async findTopicById(userId, topicId) {
      return prisma.topic.findFirst({
        where: { id: topicId, userId },
      });
    },

    async createTopic(userId, subjectId, input) {
      const count = await prisma.topic.count({
        where: { userId, subjectId },
      });
      const created = await prisma.topic.create({
        data: {
          userId,
          subjectId,
          parentTopicId: input.parentTopicId ?? null,
          title: input.title.trim(),
          orderIndex: input.orderIndex ?? count,
        },
      });
      return mapTopic(created);
    },

    async updateTopic(userId, topicId, input) {
      const existing = await prisma.topic.findFirst({
        where: { id: topicId, userId },
      });
      if (!existing) return null;

      const updated = await prisma.topic.update({
        where: { id: topicId },
        data: {
          title: input.title !== undefined ? input.title.trim() : undefined,
          orderIndex: input.orderIndex,
          isCompleted: input.isCompleted,
          completedAt:
            input.isCompleted === undefined
              ? undefined
              : input.isCompleted
                ? new Date()
                : null,
        },
      });
      return mapTopic(updated);
    },

    async deleteTopic(userId, topicId) {
      const res = await prisma.topic.deleteMany({
        where: { id: topicId, userId },
      });
      return res.count > 0;
    },
  };
}
