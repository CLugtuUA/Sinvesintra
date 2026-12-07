import { SectionShell } from "@/components/layout/SectionShell";

export default function AdminPage() {
  return (
    <SectionShell
      code="Pressroom · Governance"
      title="Administrative Dashboard"
      subtitle="Role-protected CMS for publications, custom publication types, categories, collections, visual plates, 3D scenes, PayPal bookstore products, newsletter, and analytics."
      noticeTitle="Administrative modules activate in Stages 2–3."
      noticeDescription="Supabase Auth RBAC and the administrative pressroom workspace will be mounted after database schema and authentication setup in Stage 2."
    />
  );
}

