import { getIcon } from "@/lib/icons";

interface IconProps {
  name: string;
  size?: number;
  /** Use the brand color instead of the current text color. */
  brand?: boolean;
  className?: string;
}

export function Icon({ name, size = 20, brand = false, className }: IconProps) {
  const icon = getIcon(name);
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <path fill={brand ? icon.color : "currentColor"} d={icon.path} />
    </svg>
  );
}
