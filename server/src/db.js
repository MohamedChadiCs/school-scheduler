import { PrismaClient } from '@prisma/client';

export const db = new PrismaClient();

// Mock newId for legacy code
export function newId() {
  return 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2,8);
}

// Custom settings logic required by routes
const originalSettings = db.settings;
db.settings = {
  ...originalSettings,
  get: async () => {
    let s = await originalSettings.findUnique({ where: { id: 'singleton' } });
    if (!s) {
      s = await originalSettings.create({
        data: { id: 'singleton', smtpHost: '', smtpPort: 587, smtpUser: '', smtpPass: '', senderEmail: '', senderName: 'SchoolSync' }
      });
    }
    return s;
  },
  update: async (data) => {
    return await originalSettings.upsert({
      where: { id: 'singleton' },
      create: { ...data, id: 'singleton' },
      update: data,
    });
  }
};

export async function initDb() {
  try {
    await db.$connect();
    console.log('🍃 Connected to Supabase PostgreSQL via Prisma');
  } catch (error) {
    console.error('Failed to connect to Prisma database:', error);
    throw error;
  }
}
