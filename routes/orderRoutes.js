const express = require("express");
const router = express.Router();

const { checkout,
    getMyOrders,
    getAllOrders,
    updateOrderStatus,
 } = require("../controllers/orderController");
const authMiddleware = require("../middleware/authMiddleware");
const adminMiddleware = require("../middleware/adminMiddleware");

// Customer
router.get("/", authMiddleware, getMyOrders);

// Checkout
router.post("/checkout", authMiddleware, checkout);

// Admin
router.get("/all", authMiddleware, adminMiddleware, getAllOrders);
router.put("/:id/status", authMiddleware, adminMiddleware, updateOrderStatus);

module.exports = router;