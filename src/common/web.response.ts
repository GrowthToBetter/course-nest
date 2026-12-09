export class Paging {
  size: number;
  total_page: number;
  current_page: number;
}

export class WebResponse<T> {
  data?: T;
  errors?: unknown;
  paging?: Paging;
}
