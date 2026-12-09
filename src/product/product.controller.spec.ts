import { Test, TestingModule } from '@nestjs/testing';
import { User } from '@prisma/client';
import { ProductController } from './product.controller';
import { ProductResponse } from './product.dto';
import { ProductService } from './product.service';

describe('ProductController', () => {
  let controller: ProductController;
  const now = new Date();
  const sampleProduct: ProductResponse = {
    id: 1,
    name: 'Monitor',
    price: 2500000,
    stock: 4,
    user_id: 1,
    created_at: now,
    updated_at: now,
  };

  const serviceMock = {
    search: jest.fn(),
    findById: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ProductController],
      providers: [{ provide: ProductService, useValue: serviceMock }],
    }).compile();

    controller = module.get(ProductController);
  });

  it('should delegate CRUD operations to ProductService', async () => {
    const user: User = {
      id: 1,
      username: 'eko',
      password: 'hashed-password',
      first_name: 'Eko',
      last_name: 'Khannedy',
      role: 'admin',
    };

    serviceMock.create.mockResolvedValue(sampleProduct);
    serviceMock.search.mockResolvedValue({
      data: [sampleProduct],
      paging: { current_page: 1, size: 10, total_page: 1 },
    });
    serviceMock.findById.mockResolvedValue(sampleProduct);
    serviceMock.update.mockResolvedValue({ ...sampleProduct, stock: 7 });
    serviceMock.delete.mockResolvedValue(true);

    expect(
      (await controller.create({ name: 'Monitor', price: 2500000, stock: 4 }, user))
        .data?.id,
    ).toBe(1);
    expect((await controller.search({})).data).toHaveLength(1);
    expect((await controller.findById(1)).data?.name).toBe('Monitor');
    expect((await controller.update(1, { stock: 7 })).data?.stock).toBe(7);
    expect((await controller.delete(1)).data).toBe(true);
  });
});
