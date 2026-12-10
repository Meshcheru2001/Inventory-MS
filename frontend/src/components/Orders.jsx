import React, { useState, useEffect, useRef } from "react";
import axiosInstance from "../utils/api";
import { useAuth } from "../context/AuthContext";
import { formatKES } from "../utils/Currency";

const PaymentBadge = ({ status }) => {
  const styles = {
    unpaid:  "bg-gray-100 text-gray-500",
    pending: "bg-yellow-100 text-yellow-700",
    paid:    "bg-green-100 text-green-700",
    failed:  "bg-red-100 text-red-600",
  };
  const labels = {
    unpaid:  "Unpaid",
    pending: "Pending...",
    paid:    "✅ Paid",
    failed:  "❌ Failed",
  };
  return (
    <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${styles[status] || styles.unpaid}`}>
      {labels[status] || "Unpaid"}
    </span>
  );
};

const MpesaModal = ({ order, onClose, onSuccess }) => {
  const [phone, setPhone] = useState("");
  const [step, setStep] = useState("input"); // input | sending | polling | done | failed
  const [receipt, setReceipt] = useState(null);
  const pollRef = useRef(null);

  const stopPolling = () => {
    if (pollRef.current) clearInterval(pollRef.current);
  };

  const pollStatus = (checkoutRequestId) => {
    let attempts = 0;
    pollRef.current = setInterval(async () => {
      attempts++;
      try {
        const { data } = await axiosInstance.get(`/mpesa/status/${checkoutRequestId}`);
        if (data.status === "success") {
          stopPolling();
          setReceipt(data.mpesaReceiptNumber);
          setStep("done");
          onSuccess(order._id, data.mpesaReceiptNumber);
        } else if (data.status === "failed") {
          stopPolling();
          setStep("failed");
        }
      } catch (_) {}
      if (attempts >= 40) {
        stopPolling();
        setStep("failed");
      }
    }, 3000);
  };

  const handleSubmit = async () => {
    if (!phone.trim()) return;
    setStep("sending");
    try {
      const { data } = await axiosInstance.post("/mpesa/stkpush", {
        phone: phone.trim(),
        amount: order.totalPrice,
        orderId: order._id,
      });
      if (data.success) {
        setStep("polling");
        pollStatus(data.checkoutRequestId);
      } else {
        setStep("failed");
      }
    } catch {
      setStep("failed");
    }
  };

  useEffect(() => () => stopPolling(), []);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm mx-4 overflow-hidden">
        <div className="bg-green-600 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-2xl">📱</span>
            <span className="text-white font-bold text-lg">Lipa Na M-Pesa</span>
          </div>
          {(step === "input" || step === "done" || step === "failed") && (
            <button onClick={onClose} className="text-white/80 hover:text-white text-xl font-bold">✕</button>
          )}
        </div>

        <div className="px-6 py-5">
          <div className="bg-gray-50 rounded-xl p-3 mb-4 text-sm">
            <div className="flex justify-between text-gray-600">
              <span>Product</span>
              <span className="font-medium text-gray-800">{order.product?.name}</span>
            </div>
            <div className="flex justify-between text-gray-600 mt-1">
              <span>Amount</span>
              <span className="font-bold text-green-700">{formatKES(order.totalPrice)}</span>
            </div>
          </div>

          {step === "input" && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                M-Pesa Phone Number
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="e.g. 0712345678 or 254712345678"
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
              />
              <button
                onClick={handleSubmit}
                disabled={!phone.trim()}
                className="mt-4 w-full bg-green-600 hover:bg-green-700 disabled:bg-gray-300 text-white font-bold py-2.5 rounded-lg transition"
              >
                Send STK Push
              </button>
            </div>
          )}

          {step === "sending" && (
            <div className="text-center py-4">
              <div className="animate-spin h-10 w-10 border-4 border-green-600 border-t-transparent rounded-full mx-auto mb-3"></div>
              <p className="text-gray-700 font-medium">Sending payment request...</p>
            </div>
          )}

          {step === "polling" && (
            <div className="text-center py-4">
              <div className="text-4xl mb-3 animate-bounce">📲</div>
              <p className="text-gray-800 font-semibold">Check your phone!</p>
              <p className="text-gray-500 text-sm mt-1">Enter your M-Pesa PIN to complete payment</p>
              <div className="flex items-center justify-center gap-1 mt-3">
                <div className="h-2 w-2 bg-green-500 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
                <div className="h-2 w-2 bg-green-500 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
                <div className="h-2 w-2 bg-green-500 rounded-full animate-bounce"></div>
              </div>
              <p className="text-xs text-gray-400 mt-3">Waiting for confirmation...</p>
            </div>
          )}

          {step === "done" && (
            <div className="text-center py-4">
              <div className="text-5xl mb-3">✅</div>
              <p className="text-green-700 font-bold text-lg">Payment Confirmed!</p>
              {receipt && (
                <p className="text-gray-500 text-sm mt-1">
                  Receipt: <span className="font-mono font-semibold text-gray-700">{receipt}</span>
                </p>
              )}
              <button
                onClick={onClose}
                className="mt-4 w-full bg-green-600 hover:bg-green-700 text-white font-bold py-2.5 rounded-lg transition"
              >
                Done
              </button>
            </div>
          )}

          {step === "failed" && (
            <div className="text-center py-4">
              <div className="text-5xl mb-3">❌</div>
              <p className="text-red-600 font-bold text-lg">Payment Failed</p>
              <p className="text-gray-500 text-sm mt-1">Cancelled or timed out. Please try again.</p>
              <button
                onClick={() => setStep("input")}
                className="mt-4 w-full bg-green-600 hover:bg-green-700 text-white font-bold py-2.5 rounded-lg transition"
              >
                Try Again
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const Orders = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const { user } = useAuth();

  useEffect(() => {
    const fetchOrders = async () => {
      if (!user || !user.userId) return;
      setLoading(true);
      try {
        const endpoint = user.role === "admin" ? "/order" : `/order/${user.userId}`;
        const response = await axiosInstance.get(endpoint, {
          headers: { Authorization: `Bearer ${localStorage.getItem("ims_token")}` },
        });
        if (response.data.success) setOrders(response.data.orders);
      } catch (err) {
        console.error("Order Fetch Error:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchOrders();
  }, [user?.userId, user?.role]);

  const handlePaymentSuccess = (orderId, receipt) => {
    setOrders((prev) =>
      prev.map((o) =>
        o._id === orderId
          ? { ...o, paymentStatus: "paid", mpesaReceiptNumber: receipt }
          : o
      )
    );
  };

  return (
    <div className="container mx-auto p-4">
      <h1 className="text-2xl font-bold mb-6 text-gray-800">
        {user?.role === "admin" ? "Inventory Order Management" : "My Order History"}
      </h1>

      {loading ? (
        <div className="flex items-center gap-2 text-blue-600 font-medium">
          <div className="animate-spin h-5 w-5 border-2 border-blue-600 border-t-transparent rounded-full"></div>
          Loading Orders...
        </div>
      ) : (
        <div className="overflow-x-auto bg-white rounded-xl shadow-md border border-gray-100">
          <table className="min-w-full">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                <th className="p-4 text-left text-xs font-semibold text-gray-500 uppercase">S NO</th>
                {user?.role === "admin" && (
                  <>
                    <th className="p-4 text-left text-xs font-semibold text-gray-500 uppercase">Customer</th>
                    <th className="p-4 text-left text-xs font-semibold text-gray-500 uppercase">Address</th>
                  </>
                )}
                <th className="p-4 text-left text-xs font-semibold text-gray-500 uppercase">Product</th>
                <th className="p-4 text-left text-xs font-semibold text-gray-500 uppercase">Category</th>
                <th className="p-4 text-left text-xs font-semibold text-gray-500 uppercase">Qty</th>
                <th className="p-4 text-left text-xs font-semibold text-gray-500 uppercase">Total Price</th>
                <th className="p-4 text-left text-xs font-semibold text-gray-500 uppercase">Date</th>
                <th className="p-4 text-center text-xs font-semibold text-gray-500 uppercase">Payment</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100">
              {orders.map((order, index) => (
                <tr key={order._id} className="hover:bg-blue-50/50 transition-colors">
                  <td className="p-4 text-sm text-gray-600">{index + 1}</td>
                  {user?.role === "admin" && (
                    <>
                      <td className="p-4 text-sm font-medium text-gray-700">
                        {order.user?.name || <span className="text-red-400 italic">Deleted User</span>}
                      </td>
                      <td className="p-4 text-sm text-gray-500">{order.user?.address || "N/A"}</td>
                    </>
                  )}
                  <td className="p-4 text-sm text-gray-700 font-medium">
                    {order.product?.name || <span className="text-gray-400">Removed Product</span>}
                  </td>
                  <td className="p-4 text-sm text-gray-500">{order.product?.category?.name || "N/A"}</td>
                  <td className="p-4 text-sm text-gray-600">{order.quantity}</td>
                  <td className="p-4 text-sm font-bold text-green-700">{formatKES(order.totalPrice)}</td>
                  <td className="p-4 text-sm text-gray-500">
                    {new Date(order.orderDate).toLocaleDateString()}
                  </td>
                  <td className="p-4 text-center">
                    {user?.role === "admin" ? (
                      <PaymentBadge status={order.paymentStatus || "unpaid"} />
                    ) : order.paymentStatus === "paid" ? (
                      <div className="flex flex-col items-center gap-1">
                        <PaymentBadge status="paid" />
                        {order.mpesaReceiptNumber && (
                          <span className="text-xs text-gray-400 font-mono">{order.mpesaReceiptNumber}</span>
                        )}
                      </div>
                    ) : (
                      <div className="flex flex-col items-center gap-1">
                        {order.paymentStatus === "pending" && <PaymentBadge status="pending" />}
                        {order.paymentStatus === "failed" && <PaymentBadge status="failed" />}
                        <button
                          onClick={() => setSelectedOrder(order)}
                          disabled={order.paymentStatus === "pending"}
                          className={`px-4 py-1.5 rounded-lg text-white text-xs font-bold shadow-sm transition ${
                            order.paymentStatus === "pending"
                              ? "bg-gray-300 cursor-not-allowed"
                              : "bg-green-600 hover:bg-green-700 active:scale-95"
                          }`}
                        >
                          {order.paymentStatus === "pending" ? "PENDING..." : "PAY WITH M-PESA"}
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {orders.length === 0 && (
            <div className="p-8 text-center">
              <p className="text-gray-400">No orders found in the database.</p>
            </div>
          )}
        </div>
      )}

      {selectedOrder && (
        <MpesaModal
          order={selectedOrder}
          onClose={() => setSelectedOrder(null)}
          onSuccess={(orderId, receipt) => {
            handlePaymentSuccess(orderId, receipt);
            setSelectedOrder(null);
          }}
        />
      )}
    </div>
  );
};

export default Orders;