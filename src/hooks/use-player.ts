import { useSuspenseQuery } from "@tanstack/react-query";
import { getRouteApi } from "@tanstack/react-router";
import { profileOptions } from "@/lib/classwars-data";
export function usePlayer() {
  const { userId } = getRouteApi("/_authenticated").useRouteContext();
  return useSuspenseQuery(profileOptions(userId)).data;
}
