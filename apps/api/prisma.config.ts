import 'dotenv/config';
import { defineConfig } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  datasource: {
    url:
      process.env['DATABASE_URL'] ??
      'postgresql://buddy:buddy@localhost:5435/company_buddy',
  },
});
