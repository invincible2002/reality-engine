import { redirect } from "next/navigation";
import { ORIGIN_WORLD_ID } from "@/core/worlds";

export default function ExploreIndexPage() {
  redirect(`/explore/${ORIGIN_WORLD_ID}`);
}
