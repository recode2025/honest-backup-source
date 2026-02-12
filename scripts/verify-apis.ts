
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const BASE_URL = 'http://localhost:3000/api';

async function verifyApis() {
  console.log('Starting API verification...');
  const getErrorMessage = (error: unknown) => error instanceof Error ? error.message : String(error);

  try {
    // 1. Check Stats API (was 500 error)
    console.log('Checking Stats API...');
    try {
        const statsRes = await fetch(`${BASE_URL}/manager/dashboard/stats`);
        if (statsRes.ok) {
            console.log('Stats API OK:', statsRes.status);
        } else {
            console.error('Stats API Failed:', statsRes.status, await statsRes.text());
        }
    } catch (e) {
        console.error('Stats API Error:', getErrorMessage(e));
    }

    // 2. Check OSS Sign API
    console.log('Checking OSS Sign API...');
    try {
        const signRes = await fetch(`${BASE_URL}/oss/sign?scope=public`);
        if (signRes.ok) {
            const data = await signRes.json();
            console.log('OSS Sign Public OK:', signRes.status, data.dir === 'public/inquiries/' ? 'Dir Correct' : 'Dir Incorrect');
        } else {
            console.error('OSS Sign Public Failed:', signRes.status);
        }
    } catch (e) {
        console.error('OSS Sign Public Error:', getErrorMessage(e));
    }

    // 3. Check Config API (Read)
    console.log('Checking Config API...');
    try {
        const configRes = await fetch(`${BASE_URL}/config`);
        if (configRes.ok) {
            console.log('Config API OK:', configRes.status);
        } else {
            console.error('Config API Failed:', configRes.status);
        }
    } catch (e) {
        console.error('Config API Error:', getErrorMessage(e));
    }

    // 4. Verify Operation Logs exist
    console.log('Verifying Operation Logs...');
    const logs = await prisma.operationLog.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' }
    });
    console.log('Recent Logs:', logs.map(l => `${l.action} by ${l.operator}`));

  } catch (error) {
    console.error('Verification script error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

verifyApis();
