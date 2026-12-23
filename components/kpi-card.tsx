import { Stat } from "@/components/app-ui";

interface KpiCardProps {
  title: string;
  value: string | number;
  description?: string;
  /** Kept for call-site compatibility; figures carry no decorative icon. */
  icon?: string;
}

/* A figure cell; place inside <StatGrid> so cells share hairlines. */
export function KpiCard({ title, value, description }: KpiCardProps) {
  return <Stat label={title} value={value} sub={description} />;
}
