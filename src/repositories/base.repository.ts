export interface IBaseRepository<T> {
  getById(id: string): Promise<T | undefined>;
  getAll(): Promise<T[]>;
  create(entity: T): Promise<string>;
  update(id: string, changes: Partial<T>): Promise<void>;
  delete(id: string): Promise<void>;
  deleteAll(): Promise<void>;
}
