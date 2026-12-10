import axios from "axios";
import moment from "moment";
import Transaction from "../models/Transaction.js";
import Order from "../models/Order.js";

const getAccessToken = async () => {
  const response = await axios.get(
    "https://sandbox.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials",
    {
      auth: {
        username: process.env.MPESA_CONSUMER_KEY,
        password: process.env.MPESA_CONSUMER_SECRET,
      },
    }
  );
  return response.data.access_token;
};

// POST /api/mpesa/stkpush
export const stkPush = async (req, res) => {
  try {
    const { phone, amount, orderId } = req.body;

    if (!phone || !amount || !orderId) {
      return res.status(400).json({
        success: false,
        message: "Phone, amount & orderId are required",
      });
    }

    const formattedPhone = phone.toString().replace(/^0/, "254").replace(/^\+/, "");

    const shortCode = process.env.MPESA_SHORTCODE;
    const passkey = process.env.MPESA_PASSKEY;
    const callbackUrl = process.env.CALLBACK_URL;

    const timestamp = moment().format("YYYYMMDDHHmmss");
    const password = Buffer.from(shortCode + passkey + timestamp).toString("base64");

    const accessToken = await getAccessToken();

    const stkResponse = await axios.post(
      "https://sandbox.safaricom.co.ke/mpesa/stkpush/v1/processrequest",
      {
        BusinessShortCode: shortCode,
        Password: password,
        Timestamp: timestamp,
        TransactionType: "CustomerPayBillOnline",
        Amount: Math.ceil(Number(amount)),
        PartyA: formattedPhone,
        PartyB: shortCode,
        PhoneNumber: formattedPhone,
        CallBackURL: callbackUrl,
        AccountReference: `INV-${orderId}`,
        TransactionDesc: "Inventory Order Payment",
      },
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
      }
    );

    const { CheckoutRequestID, MerchantRequestID } = stkResponse.data;

    await Transaction.create({
      orderId,
      phone: formattedPhone,
      amount: Math.ceil(Number(amount)),
      checkoutRequestId: CheckoutRequestID,
      merchantRequestId: MerchantRequestID,
    });

    await Order.findByIdAndUpdate(orderId, { paymentStatus: "pending" });

    return res.json({
      success: true,
      message: "STK Push sent successfully 📱",
      checkoutRequestId: CheckoutRequestID,
    });
  } catch (error) {
    console.error("❌ MPESA STK ERROR:", error.response?.data || error.message);
    return res.status(500).json({
      success: false,
      message: "M-Pesa payment initiation failed",
      error: error.response?.data || error.message,
    });
  }
};

// POST /api/mpesa/callback  ← Safaricom hits this automatically
export const mpesaCallback = async (req, res) => {
  try {
    const { Body } = req.body;
    const { stkCallback } = Body;
    const { CheckoutRequestID, ResultCode, ResultDesc, CallbackMetadata } = stkCallback;

    if (ResultCode === 0) {
      const items = CallbackMetadata?.Item || [];
      const receipt = items.find((i) => i.Name === "MpesaReceiptNumber")?.Value;

      const txn = await Transaction.findOneAndUpdate(
        { checkoutRequestId: CheckoutRequestID },
        { status: "success", mpesaReceiptNumber: receipt, resultDesc: ResultDesc },
        { new: true }
      );

      if (txn) {
        await Order.findByIdAndUpdate(txn.orderId, {
          paymentStatus: "paid",
          mpesaReceiptNumber: receipt,
        });
      }
    } else {
      const txn = await Transaction.findOneAndUpdate(
        { checkoutRequestId: CheckoutRequestID },
        { status: "failed", resultDesc: ResultDesc },
        { new: true }
      );
      if (txn) {
        await Order.findByIdAndUpdate(txn.orderId, { paymentStatus: "failed" });
      }
    }

    return res.status(200).json({ ResultCode: 0, ResultDesc: "Accepted" });
  } catch (error) {
    console.error("❌ CALLBACK ERROR:", error.message);
    return res.status(200).json({ ResultCode: 0, ResultDesc: "Accepted" });
  }
};

// GET /api/mpesa/status/:checkoutRequestId
export const getPaymentStatus = async (req, res) => {
  try {
    const txn = await Transaction.findOne({
      checkoutRequestId: req.params.checkoutRequestId,
    });

    if (!txn) {
      return res.status(404).json({ success: false, message: "Transaction not found" });
    }

    return res.json({
      success: true,
      status: txn.status,
      mpesaReceiptNumber: txn.mpesaReceiptNumber,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};