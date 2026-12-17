import type { HTMLAttributes } from "react";
import { cn } from "@/common/lib/utils/cn.util";

const Badge = ({ className, ...props }: HTMLAttributes<HTMLSpanElement>) => (
  <span
    className={cn(
      "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium tracking-tight",
      className
    )}
    {...props}
  />
);

export default Badge;
