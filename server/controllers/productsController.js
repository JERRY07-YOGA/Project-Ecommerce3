import { store } from '../models/store.js';

export const getProducts = async (req, res) => {
  const products = await store.listProducts(req.query);
  res.json({
    products,
    total: products.length
  });
};

export const getProductById = async (req, res) => {
  const product = await store.getProduct(req.params.identifier);

  if (!product) {
    return res.status(404).json({
      message: 'Product not found.'
    });
  }

  const products = await store.listProducts();
  const related = products
    .filter((entry) => entry.category === product.category && entry.id !== product.id)
    .slice(0, 4);

  return res.json({
    product,
    related
  });
};

export const getCategories = async (_req, res) => {
  const categories = await store.getCategories();
  res.json({ categories });
};

export const createProduct = async (req, res) => {
  const product = await store.createProduct(req.body);
  res.status(201).json({ product });
};

export const updateProduct = async (req, res) => {
  const product = await store.updateProduct(req.params.id, req.body);
  res.json({ product });
};

export const deleteProduct = async (req, res) => {
  const product = await store.deleteProduct(req.params.id);
  res.json({ product });
};
