# Inventory and Data Management System API

A RESTful inventory management backend built with **Node.js**, **Express**, and **MongoDB (Mongoose)**. It supports product CRUD, filtering, sorting, pagination, stock adjustments, low-stock detection, and category-wise inventory summaries.

## Features

- Create, read, update, and delete products
- Filter by category, supplier, price range, and search term
- Sort and paginate product listings
- Calculate product stock value
- Identify products at or below their reorder level
- Generate category-wise inventory summaries
- Adjust stock atomically and prevent negative inventory
- Validate MongoDB product IDs and return structured API errors

## Requirements

- Node.js 18+ and npm
- MongoDB (local or MongoDB Atlas)

## Setup

1. Clone this repository and enter the folder:

   ```bash
   git clone https://github.com/FTYASHBANSAL/WEB-DEV-ASSIGNMENT-3-.git
   cd WEB-DEV-ASSIGNMENT-3-
   ```

2. Install dependencies:

   ```bash
   npm install
   ```

3. Copy `.env.example` to `.env` and set your MongoDB connection string:

   ```env
   PORT=5000
   MONGO_URI=mongodb://127.0.0.1:27017/inventory_db
   ```

   Keep `.env` private. Never commit database credentials.

4. Start the server:

   ```bash
   npm run dev
   ```

   Or use `npm start` for normal mode. Once MongoDB connects, the API runs at `http://localhost:5000`.

## API

Base URL: `http://localhost:5000/api/products`. Send JSON request bodies with `Content-Type: application/json`.

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/products` | List products with filtering, sorting, and pagination |
| POST | `/api/products` | Create a product |
| GET | `/api/products/:id` | Get a product |
| PUT | `/api/products/:id` | Update a product |
| DELETE | `/api/products/:id` | Delete a product |
| PATCH | `/api/products/:id/stock` | Increase or decrease stock |
| GET | `/api/products/low-stock` | List products at/below reorder level |
| GET | `/api/products/summary` | Category-wise inventory totals |

### Product filters

The list endpoint supports `category`, `supplier`, `minPrice`, `maxPrice`, `search` (name or SKU), `sort`, `page`, and `limit`.

Example:

```http
GET /api/products?category=Electronics&minPrice=100&sort=-price&page=1&limit=10
```

### Create product example

```json
{
  "name": "Wireless Mouse",
  "sku": "ELEC-003",
  "category": "Electronics",
  "price": 799,
  "quantity": 3,
  "reorderLevel": 5,
  "supplier": "Logitech"
}
```

A successful create returns `201 Created`. The response includes `stockValue` (price × quantity).

### Stock adjustment

Send `PATCH /api/products/:id/stock` with a non-zero integer `change`. Positive values add stock; negative values record a sale.

```json
{ "change": 10 }
```

The adjustment is atomic. A sale exceeding available stock is rejected with HTTP 400, so inventory cannot become negative.

### Summary fields

The category summary includes `totalItems`, `totalQuantity`, `totalStockValue`, and `avgPrice`. The low-stock endpoint considers a product low when `quantity <= reorderLevel`.

## Error responses

| Status | Meaning |
|---|---|
| 400 | Invalid ID, validation failure, invalid stock change, or insufficient stock |
| 404 | Product or route not found |
| 409 | Duplicate unique value, such as SKU |
| 500 | Unexpected server error |

## Security

- `.env` is excluded by `.gitignore`.
- Never commit credentials, API keys, or other secrets.
- Use a database user with only the permissions the application needs.

## License

No license has been specified.
