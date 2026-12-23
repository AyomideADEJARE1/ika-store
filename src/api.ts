import type { Catalog, Category, Product, Settings } from "./types";

export interface ApiError extends Error { status?: number; login?: string }

declare global {
  /** The catalog request index.html starts before the app loads. */
  interface Window { __ikaCatalog?: Promise<Response> }
}

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  return parse<T>(await fetch(path, { credentials: "same-origin", ...init }));
}

async function parse<T>(res: Response): Promise<T> {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error((data as { error?: string }).error || `Request failed (${res.status})`) as ApiError;
    err.status = res.status;
    err.login = (data as { login?: string }).login;
    throw err;
  }
  return data as T;
}
const send = (method: string, body: unknown): RequestInit => ({
  method, headers: { "content-type": "application/json" }, body: JSON.stringify(body),
});

export const api = {
  /** Uses the request index.html already started (once); falls back to a fresh request if that one failed. */
  catalog: () => {
    const early = window.__ikaCatalog;
    window.__ikaCatalog = undefined;
    const fresh = () => call<Catalog>("/api/catalog");
    return early ? early.then((r) => parse<Catalog>(r)).catch(fresh) : fresh();
  },
  me: () => call<{ email: string; mode: "dev" | "access" | "password" }>("/api/admin/me"),
  login: (password: string) => call<{ ok: true }>("/api/login", send("POST", { password })),
  logout: () => call<{ ok: true }>("/api/logout", { method: "POST" }),
  products: () => call<{ products: Product[] }>("/api/admin/products"),
  createProduct: (p: Partial<Product>) => call<{ product: Product }>("/api/admin/products", send("POST", p)),
  updateProduct: (id: number, p: Partial<Product>) => call<{ product: Product }>(`/api/admin/products/${id}`, send("PUT", p)),
  deleteProduct: (id: number) => call<{ ok: true }>(`/api/admin/products/${id}`, { method: "DELETE" }),
  categories: () => call<{ categories: Category[] }>("/api/admin/categories"),
  createCategory: (name: string) => call<{ category: Category }>("/api/admin/categories", send("POST", { name })),
  updateCategory: (id: string, name: string, sort?: number) => call(`/api/admin/categories/${id}`, send("PUT", { name, sort })),
  deleteCategory: (id: string) => call(`/api/admin/categories/${id}`, { method: "DELETE" }),
  settings: () => call<{ settings: Settings }>("/api/admin/settings"),
  saveSettings: (s: Partial<Settings>) => call<{ settings: Settings }>("/api/admin/settings", send("PUT", s)),
  upload: (file: Blob, name = "photo.jpg", thumb?: Blob) => {
    const fd = new FormData();
    fd.append("file", file, name);
    if (thumb) fd.append("thumb", thumb, "photo.sm.webp");
    return call<{ url: string }>("/api/admin/upload", { method: "POST", body: fd });
  },
};

export const naira = (n: number) => "₦" + n.toLocaleString("en-NG");
