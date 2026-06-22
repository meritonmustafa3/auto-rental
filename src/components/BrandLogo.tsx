import Link from "next/link";
import { RENTAL_COMPANY_NAME, RENTAL_LOGO_PATH } from "@/lib/company";

const variantStyles = {
  navbar: {
    wrapper: "flex h-8 w-[150px] shrink-0 items-center sm:h-9 sm:w-[200px] md:h-10 md:w-[240px]",
    image: "h-full w-full object-contain object-left",
  },
  default: {
    wrapper: "flex h-9 w-[180px] shrink-0 items-center sm:h-10 sm:w-[220px]",
    image: "h-full w-full object-contain object-left",
  },
  print: {
    wrapper: "flex h-14 w-[280px] items-center",
    image: "h-full w-full object-contain object-left",
  },
} as const;

export function BrandLogo({
  href,
  className = "",
  variant = "default",
}: {
  href?: string;
  className?: string;
  variant?: keyof typeof variantStyles;
}) {
  const styles = variantStyles[variant];

  const logo = (
    <div className={styles.wrapper}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={RENTAL_LOGO_PATH} alt={RENTAL_COMPANY_NAME} className={styles.image} />
    </div>
  );

  if (href) {
    return (
      <Link href={href} className={`inline-block ${className}`}>
        {logo}
      </Link>
    );
  }

  return <div className={`inline-block ${className}`}>{logo}</div>;
}
