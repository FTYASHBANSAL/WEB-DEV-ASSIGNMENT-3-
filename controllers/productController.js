const Product = require('../models/Product');

const notFoundErr = () => {
  const e = new Error('Product not found');
  e.statusCode = 404;
  return e;
};

// POST /api/products
exports.createProduct = async (req, res, next) => {
  try {
    const product = await Product.create(req.body);
    res.status(201).json(product);
  } catch (err) {
    next(err);
  }
};

// GET /api/products?category=&minPrice=&maxPrice=&search=&sort=&page=&limit=
exports.getProducts = async (req, res, next) => {
  try {
    const { category, minPrice, maxPrice, search, sort, supplier } = req.query;
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit) || 10, 1), 100);
    const esc = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

    const filter = {};
    if (category) filter.category = new RegExp(`^${esc(category)}$`, 'i');
    if (supplier) filter.supplier = new RegExp(esc(supplier), 'i');
    if (minPrice || maxPrice) {
      filter.price = {};
      if (minPrice) filter.price.$gte = Number(minPrice);
      if (maxPrice) filter.price.$lte = Number(maxPrice);
    }
    if (search) {
      const rx = new RegExp(esc(search), 'i');
      filter.$or = [{ name: rx }, { sku: rx }];
    }

    // sort=price,-quantity  ->  "price -quantity"
    const sortBy = sort ? String(sort).split(',').join(' ') : '-createdAt';

    const [total, products] = await Promise.all([
      Product.countDocuments(filter),
      Product.find(filter)
        .sort(sortBy)
        .skip((page - 1) * limit)
        .limit(limit),
    ]);

    res.json({
      total,
      page,
      totalPages: Math.ceil(total / limit),
      count: products.length,
      products,
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/products/:id
exports.getProductById = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) throw notFoundErr();
    res.json(product);
  } catch (err) {
    next(err);
  }
};

// PUT /api/products/:id
exports.updateProduct = async (req, res, next) => {
  try {
    const product = await Product.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!product) throw notFoundErr();
    res.json(product);
  } catch (err) {
    next(err);
  }
};

// PATCH /api/products/:id/stock   body: { "change": 10 } (restock) or { "change": -3 } (sale)
exports.adjustStock = async (req, res, next) => {
  try {
    const { change } = req.body;
    if (!Number.isInteger(change) || change === 0) {
      const e = new Error('"change" must be a non-zero integer');
      e.statusCode = 400;
      throw e;
    }

    // Atomic: for sales, only match when enough stock exists (no negatives, no race conditions)
    const filter = { _id: req.params.id };
    if (change < 0) filter.quantity = { $gte: -change };

    const product = await Product.findOneAndUpdate(
      filter,
      { $inc: { quantity: change } },
      { new: true, runValidators: true }
    );

    if (!product) {
      const exists = await Product.exists({ _id: req.params.id });
      if (!exists) throw notFoundErr();
      const e = new Error('Insufficient stock for this sale');
      e.statusCode = 400;
      throw e;
    }

    res.json({ message: 'Stock updated', product });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/products/:id
exports.deleteProduct = async (req, res, next) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) throw notFoundErr();
    res.json({ message: 'Product deleted', id: product._id });
  } catch (err) {
    next(err);
  }
};

// GET /api/products/low-stock  (quantity <= reorderLevel)
exports.getLowStock = async (req, res, next) => {
  try {
    const raw = await Product.aggregate([
      { $match: { $expr: { $lte: ['$quantity', '$reorderLevel'] } } },
      { $sort: { quantity: 1 } },
    ]);
    const lowStockItems = raw.map((p) => ({ ...p, stockValue: p.price * p.quantity, id: p._id }));
    res.json({ count: lowStockItems.length, lowStockItems });
  } catch (err) {
    next(err);
  }
};

// GET /api/products/summary  (category-wise aggregation)
exports.getSummary = async (req, res, next) => {
  try {
    const summary = await Product.aggregate([
      {
        $group: {
          _id: '$category',
          totalItems: { $sum: 1 },
          totalQuantity: { $sum: '$quantity' },
          totalStockValue: { $sum: { $multiply: ['$price', '$quantity'] } },
          avgPrice: { $avg: '$price' },
        },
      },
      { $sort: { totalStockValue: -1 } },
    ]);
    res.json({ categories: summary.length, summary });
  } catch (err) {
    next(err);
  }
};
