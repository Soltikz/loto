import { ListPageSkeleton } from "@/components/Skeletons";

export default function Loading() {
  return (
    <div className="accueil-chargement">
      <ListPageSkeleton />
    </div>
  );
}
