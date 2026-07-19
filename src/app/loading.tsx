import { LogoLoading } from "@/components/brand/logo-loading";

export default function Loading() {
  return (
    <div className="flex min-h-[60vh] w-full items-center justify-center">
      <LogoLoading className="h-16 w-16" />
    </div>
  );
}
