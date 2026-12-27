import { ListPageSkeleton } from "@/components/Skeletons";

export default function Loading() {
  return <ListPageSkeleton title="Organisateurs & avis" columns={2} tabs="organisateurs" />;
}
