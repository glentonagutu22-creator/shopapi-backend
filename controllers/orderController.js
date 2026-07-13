const Cart = require("../models/Cart");
const Order = require("../models/Order");

// Checkout
const checkout = async (req, res) => {
  try {
    // Find the user's cart and load product details
    const cart = await Cart.findOne({ user: req.user.id }).populate("items.product");

    if (!cart || cart.items.length === 0) {
      return res.status(400).json({
        message: "Your cart is empty",
      });
    }
    // Check stock availability
for (const item of cart.items) {
  if (item.quantity > item.product.stock) {
    return res.status(400).json({
      message: `${item.product.name} has only ${item.product.stock} item(s) left in stock.`,
    });
  }
}

    // Calculate total
    let totalAmount = 0;

    cart.items.forEach((item) => {
      totalAmount += item.product.price * item.quantity;
    });

    // Create order
    const order = await Order.create({
      user: req.user.id,
      items: cart.items,
      totalAmount,
    });
    // Reduce stock
for (const item of cart.items) {
  item.product.stock -= item.quantity;
  await item.product.save();
}

    // Clear the cart
    cart.items = [];
    await cart.save();
res.status(201).json({
  message: "Order placed successfully",
  orderId: order._id,
  totalAmount: order.totalAmount,
});

  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};
// Get logged-in user's orders
const getMyOrders = async (req, res) => {
  try {
    const orders = await Order.find({
      user: req.user.id,
    }).populate("items.product");

    res.status(200).json(orders);

  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};
// Get all orders (Admin only)
const getAllOrders = async (req, res) => {
  try {
    const orders = await Order.find()
      .populate("user", "name email")
      .populate("items.product", "name price brand");

    res.status(200).json(orders);

  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};
// Update order status (Admin only)
const updateOrderStatus = async (req, res) => {
  try {
    const { status } = req.body;

    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({
        message: "Order not found",
      });
    }

    order.status = status;

    await order.save();

    res.status(200).json({
      message: "Order status updated successfully",
      order,
    });

  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

module.exports = {
  checkout,
  getMyOrders,
  getAllOrders,
  updateOrderStatus,
};
