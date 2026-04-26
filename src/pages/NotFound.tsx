import { Link } from "react-router-dom";
import { CButton } from "@/components/ui-chronicles/Button";

const NotFound = () => {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-6 bg-background text-center">
      <h1 className="text-5xl font-semibold text-[#00C853]">404</h1>
      <p className="text-[#888888] mt-3">This page doesn't exist.</p>
      <div className="mt-8">
        <Link to="/">
          <CButton>Back home</CButton>
        </Link>
      </div>
    </div>
  );
};

export default NotFound;
