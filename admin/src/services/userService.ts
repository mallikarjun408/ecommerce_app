import type { Customer } from '../types';
import type { HttpClient } from './http';

export class UserService {
  constructor(private readonly http: HttpClient) {}

  async getRecentUsers() {
    return (await this.http.request<Customer[]>('/users?page=1&limit=20')).data;
  }
}
