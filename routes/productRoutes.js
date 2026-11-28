const express = require('express');
const c = require('../controllers/productController');
const validateId = require('../middleware/validateId');

const router = express.Router();

// Static routes MUST come before /:id
router.get('/low-stock', c.getLowStock);
router.get('/summary', c.getSummary);

router.route('/').get(c.getProducts).post(c.createProduct);
router.patch('/:id/stock', validateId, c.adjustStock);
router
  .route('/:id')
  .get(validateId, c.getProductById)
  .put(validateId, c.updateProduct)
  .delete(validateId, c.deleteProduct);

module.exports = router;
