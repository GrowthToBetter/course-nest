import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../prisma/prisma.service';
import { ProductResponse } from './product.dto';
import { ProductService } from './product.service';

describe('ProductService', () => {
  let service: ProductService;
  const now = new Date();
  const sampleProduct: ProductResponse = {
    id: 1,
    name: 'Keyboard',
    price: 500000,
    stock: 10,
    user_id: 1,
    created_at: now,
    updated_at: now,
  };

  const prismaMock = {
    product: {
      findMany: jest.fn(),
      count: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProductService,
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile();

    service = module.get(ProductService);
  });

  it('should search products with pagination metadata', async () => {
    prismaMock.product.findMany.mockResolvedValue([sampleProduct]);
    prismaMock.product.count.mockResolvedValue(15);

    const result = await service.search({
      name: 'Key',
      page: '2',
      size: '5',
    });

    expect(result.data).toEqual([sampleProduct]);
    expect(result.paging).toEqual({
      current_page: 2,
      size: 5,
      total_page: 3,
    });
  });

  it('should create, find, update, and delete product', async () => {
    prismaMock.product.create.mockResolvedValue(sampleProduct);
    prismaMock.product.findUnique.mockResolvedValue(sampleProduct);
    prismaMock.product.update.mockResolvedValue({
      ...sampleProduct,
      price: 600000,
    });
    prismaMock.product.delete.mockResolvedValue(sampleProduct);

    expect(
      await service.create({ name: 'Keyboard', price: 500000, stock: 10 }, 1),
    ).toEqual(sampleProduct);
    expect(await service.findById(1)).toEqual(sampleProduct);
    expect((await service.update(1, { price: 600000 })).price).toBe(600000);
    expect(await service.delete(1)).toBe(true);
  });

  it('should throw NotFoundException when product is missing', async () => {
    prismaMock.product.findUnique.mockResolvedValue(null);

    await expect(service.findById(999)).rejects.toThrow(NotFoundException);
    await expect(service.update(999, { name: 'Updated' })).rejects.toThrow(
      NotFoundException,
    );
    await expect(service.delete(999)).rejects.toThrow(NotFoundException);
  });
});
