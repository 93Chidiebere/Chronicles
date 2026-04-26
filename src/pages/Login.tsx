import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { PhoneInput } from "react-international-phone";
import "react-international-phone/style.css";
import { motion, AnimatePresence } from "framer-motion";
import { CButton } from "@/components/ui-chronicles/Button";
import { OtpInput } from "@/components/OtpInput";
import { login } from "@/services/chroniclesService";
import { cn } from "@/lib/utils";

export default function Login() {
  const nav = useNavigate();
  const [step, setStep] = useState(1);
  const [phone, setPhone] = useState("+234");
  const [countdown, setCountdown] = useState(60);

  useEffect(() => {
    if (step !== 2) return;
    setCountdown(60);
    const t = setInterval(() => setCountdown((c) => (c > 0 ? c - 1 : 0)), 1000);
    return () => clearInterval(t);
  }, [step]);

  const onComplete = async () => {
    await login(phone);
    nav("/dashboard");
  };

  return (
    <div className="min-h-screen flex flex-col bg-background px-5 py-8 max-w-md mx-auto w-full">
      <div className="flex justify-center gap-2 mb-10">
        {[1, 2].map((i) => (
          <div
            key={i}
            className={cn(
              "h-2 rounded-full transition-all",
              step === i ? "w-8 bg-[#00C853]" : "w-2 bg-[#2A2A2A]"
            )}
          />
        ))}
      </div>
      <AnimatePresence mode="wait">
        {step === 1 ? (
          <motion.div
            key="l1"
            initial={{ opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -12 }}
            className="flex-1 flex flex-col"
          >
            <h2 className="text-2xl font-semibold">Welcome back</h2>
            <p className="text-[#888888] mt-2">Enter your phone number</p>
            <div className="mt-8">
              <PhoneInput
                defaultCountry="ng"
                value={phone}
                onChange={(p) => setPhone(p)}
              />
            </div>
            <div className="mt-auto pt-8">
              <CButton fullWidth onClick={() => setStep(2)} disabled={phone.length < 8}>
                Continue
              </CButton>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="l2"
            initial={{ opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -12 }}
            className="flex-1 flex flex-col"
          >
            <h2 className="text-2xl font-semibold">Enter the code</h2>
            <p className="text-[#888888] mt-2">Sent to {phone}</p>
            <div className="mt-8">
              <OtpInput onComplete={onComplete} />
            </div>
            <div className="mt-6 text-sm text-[#888888]">
              {countdown > 0 ? (
                <>Resend code in {countdown}s</>
              ) : (
                <button className="text-[#00C853]" onClick={() => setCountdown(60)}>
                  Resend code
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
