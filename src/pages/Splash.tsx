import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { CButton } from "@/components/ui-chronicles/Button";

export default function Splash() {
  const nav = useNavigate();
  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-6 bg-background">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="text-center max-w-sm w-full"
      >
        <h1 className="text-5xl font-semibold text-[#00C853] tracking-tight">
          Chronicles
        </h1>
        <p className="mt-4 text-[#888888] text-base">
          Your agreements. Your records. Your proof.
        </p>

        <div className="mt-12 flex flex-col gap-3">
          <CButton fullWidth onClick={() => nav("/signup")}>
            Create account
          </CButton>
          <CButton fullWidth variant="ghost" onClick={() => nav("/login")}>
            I already have an account
          </CButton>
        </div>
      </motion.div>
    </div>
  );
}
