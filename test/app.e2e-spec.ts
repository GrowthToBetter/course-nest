import { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { Test, TestingModule } from '@nestjs/testing';
import helmet from 'helmet';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { AuthResponse } from '../src/auth/auth.dto';
import { Paging } from '../src/common/web.response';
import { PrismaService } from '../src/prisma/prisma.service';
import { ProductResponse } from '../src/product/product.dto';

describe('API (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  const suffix = Date.now();
  const adminUsername = `admin_${suffix}`;
  const operatorUsername = `operator_${suffix}`;
  const memberUsername = `member_${suffix}`;
  let adminToken: string;
  let operatorToken: string;
  let memberToken: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.use(helmet());
    app.enableCors();

    const swaggerConfig = new DocumentBuilder()
      .setTitle('NestJS Course API')
      .setVersion('1.0')
      .addBearerAuth()
      .build();
    const document = SwaggerModule.createDocument(app, swaggerConfig);
    SwaggerModule.setup('api/docs', app, document);

    await app.init();
    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    await prisma.user.deleteMany({
      where: {
        username: { in: [adminUsername, operatorUsername, memberUsername] },
      },
    });
    await app.close();
  });

  it('should register, login with bcrypt + JWT, and access /api/auth/me', async () => {
    const registerAdmin = await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        username: adminUsername,
        password: 'password123',
        first_name: 'Admin',
        last_name: 'User',
        role: 'admin',
      });
    expect(registerAdmin.status).toBe(201);

    await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        username: adminUsername,
        password: 'password123',
        first_name: 'Admin',
      })
      .expect(400);

    await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        username: operatorUsername,
        password: 'password123',
        first_name: 'Operator',
        role: 'operator',
      })
      .expect(201);

    await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        username: memberUsername,
        password: 'password123',
        first_name: 'Member',
        role: 'member',
      })
      .expect(201);

    await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ username: adminUsername, password: 'wrongpassword' })
      .expect(401);

    const adminLogin = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ username: adminUsername, password: 'password123' });
    expect(adminLogin.status).toBe(200);
    adminToken = (adminLogin.body as { data: AuthResponse }).data
      .access_token as string;

    const operatorLogin = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ username: operatorUsername, password: 'password123' });
    operatorToken = (operatorLogin.body as { data: AuthResponse }).data
      .access_token as string;

    const memberLogin = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ username: memberUsername, password: 'password123' });
    memberToken = (memberLogin.body as { data: AuthResponse }).data
      .access_token as string;

    await request(app.getHttpServer()).get('/api/auth/me').expect(401);

    const me = await request(app.getHttpServer())
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(me.status).toBe(200);
    const meBody = me.body as { data: AuthResponse; timestamp: string };
    expect(meBody.data.username).toBe(adminUsername);
    expect(meBody.timestamp).toBeDefined();
  });

  it('should enforce JWT auth, roles, Zod validation, and ParseIntPipe on /api/products', async () => {
    await request(app.getHttpServer())
      .post('/api/products')
      .send({ name: 'Laptop', price: 10000000, stock: 3 })
      .expect(401);

    await request(app.getHttpServer())
      .post('/api/products')
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ name: 'Laptop', price: 10000000, stock: 3 })
      .expect(403);

    await request(app.getHttpServer())
      .post('/api/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'ab', price: -10, stock: -1 })
      .expect(400);

    await request(app.getHttpServer()).get('/api/products/abc').expect(400);
    await request(app.getHttpServer()).get('/api/products/999999').expect(404);
  });

  it('should run full PostgreSQL Product CRUD with search, filtering, and pagination', async () => {
    const tag = `TestItem${suffix}`;

    const first = await request(app.getHttpServer())
      .post('/api/products')
      .set('Authorization', `Bearer ${operatorToken}`)
      .send({ name: `${tag} Alpha`, price: 500000, stock: 10 });
    expect(first.status).toBe(201);
    const firstBody = first.body as {
      data: ProductResponse;
      timestamp: string;
    };
    expect(firstBody.data.user?.username).toBe(operatorUsername);
    expect(firstBody.timestamp).toBeDefined();

    await request(app.getHttpServer())
      .post('/api/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: `${tag} Beta`, price: 1500000, stock: 5 })
      .expect(201);

    const filtered = await request(app.getHttpServer())
      .get('/api/products')
      .query({
        name: tag,
        minPrice: 400000,
        maxPrice: 2000000,
        page: 1,
        size: 1,
      });
    expect(filtered.status).toBe(200);
    const filteredBody = filtered.body as {
      data: ProductResponse[];
      paging: Paging;
      timestamp: string;
    };
    expect(filteredBody.data).toHaveLength(1);
    expect(filteredBody.paging).toEqual({
      current_page: 1,
      size: 1,
      total_page: 2,
    });
    expect(filteredBody.timestamp).toBeDefined();

    const productId = firstBody.data.id;

    const updated = await request(app.getHttpServer())
      .put(`/api/products/${productId}`)
      .set('Authorization', `Bearer ${operatorToken}`)
      .send({ price: 650000, stock: 20 });
    expect(updated.status).toBe(200);
    expect((updated.body as { data: ProductResponse }).data.price).toBe(650000);

    await request(app.getHttpServer())
      .delete(`/api/products/${productId}`)
      .set('Authorization', `Bearer ${operatorToken}`)
      .expect(403);

    await request(app.getHttpServer())
      .delete(`/api/products/${productId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    await request(app.getHttpServer())
      .get(`/api/products/${productId}`)
      .expect(404);
  });

  it('should serve Swagger OpenAPI docs and Helmet security headers', async () => {
    const docs = await request(app.getHttpServer()).get('/api/docs-json');
    expect(docs.status).toBe(200);
    expect(docs.headers['x-content-type-options']).toBe('nosniff');
    expect((docs.body as { info: { title: string } }).info.title).toBe(
      'NestJS Course API',
    );
  });
});
