import { notFound, redirect } from "next/navigation";
import { ContractPrintView } from "@/components/admin/ContractPrintView";
import { isAdminAuthenticated } from "@/lib/auth";
import { getContractPrintData } from "@/lib/contract-print";

export default async function ContractPrintPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  if (!(await isAdminAuthenticated())) {
    redirect("/admin/login");
  }

  const { id } = await params;
  const data = await getContractPrintData(id);
  if (!data) notFound();

  return <ContractPrintView data={data} />;
}
