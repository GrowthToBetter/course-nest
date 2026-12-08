import { Test, TestingModule } from '@nestjs/testing';
import { HttpException } from '@nestjs/common';
import { ProductService } from './product.service';
import { ProductRepository } from './product.repository';

describe('ProductService', () => {
  let service: ProductService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [ProductService, ProductRepository],
    }).compile();

    service = module.get<ProductService>(ProductService);
  });

  it('should create and find products', () => {
    const created = service.create(
      { name: 'Keyboard', price: 500000, stock: 10 },
      'Admin',
    );

    expect(created.id).toBe(1);
    expect(created.name).toBe('Keyboard');
    expect(created.createdBy).toBe('Admin');
    expect(service.findAll()).toHaveLength(1);
    expect(service.findById(1)).toEqual(created);
  });

  it('should update and delete product', () => {
    service.create({ name: 'Mouse', price: 200000, stock: 5 });

    const updated = service.update(1, { price: 250000, stock: 8 });
    expect(updated.price).toBe(250000);
    expect(updated.stock).toBe(8);

    expect(service.delete(1)).toBe(true);
    expect(service.findAll()).toHaveLength(0);
  });

  it('should throw 404 HttpException when product is not found', () => {
    expect(() => service.findById(999)).toThrow(HttpException);
    expect(() => service.update(999, { name: 'Updated' })).toThrow(
      HttpException,
    );
    expect(() => service.delete(999)).toThrow(HttpException);
  });
});
