import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { prisma } from '@/lib/prisma';

describe('Subscription API', () => {
  let userId: string;

  beforeAll(async () => {
    // テスト用ユーザー作成
    const user = await prisma.user.create({ data: { email: 'test@example.com' } });
    userId = user.id;
  });

  afterAll(async () => {
    await prisma.subscription.deleteMany({where: {userId}});
    await prisma.user.deleteMany({where: {id: userId}});
    await prisma.$disconnect();
  });

  it('should create a subscription', async () => {
    const subscription = await prisma.subscription.create({
      data: { name: 'Netflix', price: 1200, userId },
    });

    expect(subscription.name).toBe('Netflix');
    expect(subscription.price).toBe(1200);
    expect(subscription.userId).toBe(userId);
  });

  it('should fetch subscriptions', async () => {
    const subs = await prisma.subscription.findMany({ where: { userId } });
    expect(subs.length).toBeGreaterThan(0);
  });
});