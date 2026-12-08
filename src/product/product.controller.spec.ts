import { Test, TestingModule } from '@nestjs/testing';
import { ProductController } from './product.controller';
import { ProductService } from './product.service';
import { ProductRepository } from './product.repository';
import { User } from '@prisma/client';

describe('ProductController', () => {
  let controller: ProductController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ProductController],
      providers: [ProductService, ProductRepository],
    }).compile();

    controller = module.get<ProductController>(ProductController);
  });

  it('should create, read, update, and delete product', () => {
    const user: User = {
      id: 1,
      first_name: 'Eko',
      last_name: 'Khannedy',
      role: 'admin',
    };

    const created = controller.create(
      { name: 'Monitor', price: 2500000, stock: 4 },
      user,
    );
    expect(created.data.id).toBe(1);
    expect(created.data.createdBy).toBe('Eko');

    expect(controller.findAll().data).toHaveLength(1);
    expect(controller.findById(1).data.name).toBe('Monitor');

    const updated = controller.update(1, { stock: 7 });
    expect(updated.data.stock).toBe(7);

    expect(controller.delete(1).data).toBe(true);
  });
});
