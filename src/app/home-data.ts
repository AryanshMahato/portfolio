import { cacheLife } from "next/cache";
import * as content from "@/content";
import { homeStats, yearsBuilding } from "@/lib/stats";

export async function getHomeStats() {
  "use cache";
  cacheLife("days");
  return homeStats(content, new Date());
}

export async function getYearsBuilding() {
  "use cache";
  cacheLife("days");
  return yearsBuilding(content.experience, new Date());
}
