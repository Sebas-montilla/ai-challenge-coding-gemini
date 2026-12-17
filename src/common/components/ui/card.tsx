import type { HTMLAttributes } from "react";
import { cn } from "@/common/lib/utils/cn.util";

const Card = ({ className, ...props }: HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cn(
      "rounded-xl border border-slate-800 bg-slate-900/75 shadow-sm",
      className
    )}
    {...props}
  />
);

export default Card;
