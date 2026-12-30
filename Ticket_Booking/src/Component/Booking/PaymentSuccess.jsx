import React, { useContext, useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { CheckCircle2, AlertCircle } from "lucide-react";
import { AuthContext } from "../../Context/AuthContext";

const API_URL = import.meta.env.VITE_API_URL;

export default function PaymentSuccess() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { getAuthToken, isLoaded } = useContext(AuthContext);

  const sessionId = searchParams.get("session_id");
  const hasVerifiedRef = useRef(false);

  const [status, setStatus] = useState("verifying"); // verifying | success | error
  const [message, setMessage] = useState("Verifying your Stripe payment & locking seats...");

  useEffect(() => {
    if (!isLoaded || !sessionId || hasVerifiedRef.current) return;
    hasVerifiedRef.current = true;

    const verifyPayment = async () => {
      try {
        const token = await getAuthToken();
        const res = await fetch(`${API_URL}/api/payment/verify-session`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ sessionId }),
        });

        const data = await res.json();
        if (!res.ok) throw new Error(data.message || "Payment verification failed.");

        setStatus("success");
        setMessage("Booking confirmed! A confirmation email has been sent to your inbox.");
        setTimeout(() => navigate("/booking", { replace: true }), 2200);
      } catch (err) {
        setStatus("error");
        setMessage(err.message);
      }
    };

    verifyPayment();
  }, [isLoaded, sessionId, getAuthToken, navigate]);

  return (
    <div className="min-h-[65vh] flex items-center justify-center px-4 text-white">
      <div className="bg-zinc-900 border border-white/10 rounded-2xl p-10 max-w-md w-full text-center flex flex-col items-center gap-4">
        {status === "verifying" && (
          <div className="w-10 h-10 border-4 border-rose-500 border-t-transparent rounded-full animate-spin" />
        )}
        {status === "success" && (
          <CheckCircle2 className="w-14 h-14 text-green-400" />
        )}
        {status === "error" && (
          <AlertCircle className="w-14 h-14 text-red-400" />
        )}

        <h1 className="text-2xl font-bold">
          {status === "verifying"
            ? "Confirming Ticket..."
            : status === "success"
            ? "Payment Successful!"
            : "Verification Issue"}
        </h1>
        <p className="text-gray-400 text-sm">{message}</p>

        {status === "error" && (
          <button
            onClick={() => navigate("/booking")}
            className="mt-2 bg-rose-500 hover:bg-rose-600 px-5 py-2.5 rounded-xl text-sm font-medium cursor-pointer"
          >
            Go to My Bookings
          </button>
        )}
      </div>
    </div>
  );
}