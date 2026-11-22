export const userPageIndex = (page, count, size) => Math.min(page, Math.max(0, Math.ceil(count / size) - 1));
export const userPageRows = (users, page, size) => users.slice(page * size, (page + 1) * size);
