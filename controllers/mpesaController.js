const axios = require("axios");
const Order = require("../models/Order");

const getAccessToken = async (req, res) => {
  try {
    const auth = Buffer.from(
      `${process.env.MPESA_CONSUMER_KEY}:${process.env.MPESA_CONSUMER_SECRET}`
    ).toString("base64");

    const response = await axios.get(
      "https://sandbox.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials",
      {
        headers: {
          Authorization: `Basic ${auth}`,
        },
      }
    );

    res.json({
      access_token: response.data.access_token,
    });
  } catch (error) {
    console.error(error.response?.data || error.message);

    res.status(500).json({
      message: "Failed to get access token",
      error: error.response?.data || error.message,
    });
  }
};


const stkPush = async (req, res) => {
  try {
    const { phone, amount, orderId } = req.body;
    const order = await Order.findById(orderId);

if (!order) {
  return res.status(404).json({
    message: "Order not found",
  });
}

    // Get Access Token
    const auth = Buffer.from(
      `${process.env.MPESA_CONSUMER_KEY}:${process.env.MPESA_CONSUMER_SECRET}`
    ).toString("base64");

    const tokenResponse = await axios.get(
      "https://sandbox.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials",
      {
        headers: {
          Authorization: `Basic ${auth}`,
        },
      }
    );

    const accessToken = tokenResponse.data.access_token;

    // Generate Timestamp
    const timestamp = new Date()
      .toISOString()
      .replace(/[-:TZ.]/g, "")
      .slice(0, 14);

    // Generate Password
    const password = Buffer.from(
      process.env.MPESA_SHORTCODE +
        process.env.MPESA_PASSKEY +
        timestamp
    ).toString("base64");

    const response = await axios.post(
      "https://sandbox.safaricom.co.ke/mpesa/stkpush/v1/processrequest",
      {
        BusinessShortCode: process.env.MPESA_SHORTCODE,
        Password: password,
        Timestamp: timestamp,
        TransactionType: "CustomerPayBillOnline",
        Amount: amount,
        PartyA: phone,
        PartyB: process.env.MPESA_SHORTCODE,
        PhoneNumber: phone,
        CallBackURL: process.env.MPESA_CALLBACK_URL,
        AccountReference: "ShopAPI",
        TransactionDesc: "Payment for order",
      },
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      }
    );

   order.checkoutRequestID = response.data.CheckoutRequestID;
await order.save();

res.json({
  message: "STK Push sent successfully",
  checkoutRequestID: response.data.CheckoutRequestID,
  customerMessage: response.data.CustomerMessage,
});
  } catch (error) {
    console.error(error.response?.data || error.message);

    res.status(500).json({
      message: "STK Push Failed",
      error: error.response?.data || error.message,
    });
  }
};
const mpesaCallback = async (req, res) => {
  try {
    console.log("========== M-Pesa Callback ==========");
    console.log(JSON.stringify(req.body, null, 2));

    const callback =
      req.body.Body?.stkCallback;

    if (!callback) {
      return res.status(400).json({
        message: "Invalid callback",
      });
    }

    const order = await Order.findOne({
      checkoutRequestID: callback.CheckoutRequestID,
    });

    if (order) {
      if (callback.ResultCode === 0) {
        order.paymentStatus = "Paid";
      } else {
        order.paymentStatus = "Failed";
      }

      await order.save();
    }

    res.json({
      ResultCode: 0,
      ResultDesc: "Callback received successfully",
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: error.message,
    });
  }
};

module.exports = {
  getAccessToken,
  stkPush,
  mpesaCallback,
};