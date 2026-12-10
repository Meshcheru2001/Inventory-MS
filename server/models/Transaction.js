import mongoose from "mongoose";

const transactionSchema = new mongoose.Schema({
  orderId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Order",
    required: true,
  },
  phone: { type: String, required: true },
  amount: { type: Number, required: true },
  checkoutRequestId: { type: String, required: true, unique: true },
  merchantRequestId: { type: String },
  status: {
    type: String,
    enum: ["pending", "success", "failed"],
    default: "pending",
  },
  mpesaReceiptNumber: { type: String, default: null },
  resultDesc: { type: String, default: null },
  createdAt: { type: Date, default: Date.now },
});

const Transaction = mongoose.model("Transaction", transactionSchema);
export default Transaction;