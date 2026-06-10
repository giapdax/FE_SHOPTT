# Jewelry Shop FE

React frontend for the Spring Boot jewelry backend in `../Stationery_shop`.

## Development

```bash
npm install
npm run dev
```

The Vite dev server proxies `/api` to `http://localhost:8080`, so the backend can run on its default Spring port.

If the frontend is deployed separately from the backend, set:

```bash
VITE_API_BASE_URL=https://your-backend-domain
```

## Current Scope

- Product catalog from `GET /api/products`
- Category and brand filters from `GET /api/categories` and `GET /api/brands`
- Product detail panel
- Local cart UI ready to connect to authenticated `/api/cart` endpoints
# FE_SHOPTT
