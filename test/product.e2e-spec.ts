import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';
import { ValidationFilter } from '../src/validation/validation.filter';
import { PrismaService } from '../src/prisma/prisma/prisma.service';
import { Product } from '../src/model/product.model';

describe('ProductController (e2e)', () => {
  let app: INestApplication<App>;
  let prismaService: PrismaService;
  let adminUserId: number;
  let operatorUserId: number;
  let memberUserId: number;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalFilters(new ValidationFilter());
    await app.init();

    prismaService = app.get(PrismaService);

    const admin = await prismaService.user.create({
      data: { first_name: 'Admin', last_name: 'Product', role: 'admin' },
    });
    const operator = await prismaService.user.create({
      data: { first_name: 'Operator', last_name: 'Product', role: 'operator' },
    });
    const member = await prismaService.user.create({
      data: { first_name: 'Member', last_name: 'Product', role: 'member' },
    });

    adminUserId = admin.id;
    operatorUserId = operator.id;
    memberUserId = member.id;
  });

  afterAll(async () => {
    await prismaService.user.deleteMany({
      where: {
        id: {
          in: [adminUserId, operatorUserId, memberUserId],
        },
      },
    });
    await app.close();
  });

  it('should reject unauthenticated and unauthorized product creation', async () => {
    const unauth = await request(app.getHttpServer())
      .post('/api/products')
      .send({ name: 'Laptop', price: 10000000, stock: 3 });
    expect(unauth.status).toBe(401);

    const forbidden = await request(app.getHttpServer())
      .post('/api/products')
      .set('x-username', String(memberUserId))
      .send({ name: 'Laptop', price: 10000000, stock: 3 });
    expect(forbidden.status).toBe(403);
  });

  it('should validate payload with Zod and ValidationFilter (400)', async () => {
    const invalid = await request(app.getHttpServer())
      .post('/api/products')
      .set('x-username', String(adminUserId))
      .send({ name: 'ab', price: -10, stock: -1 });

    expect(invalid.status).toBe(400);
    const body = invalid.body as { code: number; errors: unknown[] };
    expect(body.code).toBe(400);
    expect(body.errors.length).toBeGreaterThan(0);
  });

  it('should validate id with ParseIntPipe (400) and handle not found (404)', async () => {
    const badId = await request(app.getHttpServer()).get('/api/products/abc');
    expect(badId.status).toBe(400);

    const notFound = await request(app.getHttpServer()).get(
      '/api/products/999',
    );
    expect(notFound.status).toBe(404);
  });

  it('should run full CRUD lifecycle with @Auth, @Roles, and TimeInterceptor', async () => {
    const created = await request(app.getHttpServer())
      .post('/api/products')
      .set('x-username', String(operatorUserId))
      .send({ name: 'Mechanical Keyboard', price: 750000, stock: 12 });

    expect(created.status).toBe(201);
    const createdBody = created.body as { data: Product; timestamp: string };
    expect(createdBody.data.name).toBe('Mechanical Keyboard');
    expect(createdBody.data.createdBy).toBe('Operator');
    expect(createdBody.timestamp).toBeDefined();

    const productId = createdBody.data.id;

    const list = await request(app.getHttpServer()).get('/api/products');
    expect(list.status).toBe(200);
    const listBody = list.body as { data: Product[]; timestamp: string };
    expect(listBody.data.length).toBeGreaterThanOrEqual(1);
    expect(listBody.timestamp).toBeDefined();

    const detail = await request(app.getHttpServer()).get(
      `/api/products/${productId}`,
    );
    expect(detail.status).toBe(200);
    const detailBody = detail.body as { data: Product; timestamp: string };
    expect(detailBody.data.id).toBe(productId);
    expect(detailBody.timestamp).toBeDefined();

    const updated = await request(app.getHttpServer())
      .put(`/api/products/${productId}`)
      .set('x-username', String(operatorUserId))
      .send({ price: 800000, stock: 15 });
    expect(updated.status).toBe(200);
    const updatedBody = updated.body as { data: Product; timestamp: string };
    expect(updatedBody.data.price).toBe(800000);
    expect(updatedBody.data.stock).toBe(15);
    expect(updatedBody.timestamp).toBeDefined();

    const operatorDelete = await request(app.getHttpServer())
      .delete(`/api/products/${productId}`)
      .set('x-username', String(operatorUserId));
    expect(operatorDelete.status).toBe(403);

    const adminDelete = await request(app.getHttpServer())
      .delete(`/api/products/${productId}`)
      .set('x-username', String(adminUserId));
    expect(adminDelete.status).toBe(200);
    const deleteBody = adminDelete.body as { data: boolean; timestamp: string };
    expect(deleteBody.data).toBe(true);
    expect(deleteBody.timestamp).toBeDefined();

    const afterDelete = await request(app.getHttpServer()).get(
      `/api/products/${productId}`,
    );
    expect(afterDelete.status).toBe(404);
  });
});
