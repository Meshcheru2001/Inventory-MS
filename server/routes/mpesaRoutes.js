import express from "express";
import { stkPush, mpesaCallback, getPaymentStatus } from "../controllers/mpesaController.js";

const router = express.Router();

router.post("/stkpush", stkPush);
router.post("/callback", mpesaCallback);
router.get("/status/:checkoutRequestId", getPaymentStatus);
router.get("/test", (req, res) => {
  res.json({ success: true, message: "MPESA route working ✅" });
});

export default router;