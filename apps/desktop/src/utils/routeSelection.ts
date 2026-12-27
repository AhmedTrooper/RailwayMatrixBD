export interface LoadedRouteSelectionState {
  userTrainModel: string | null;
  userTrainName: string | null;
  journeyDate: string | null;
  routeList: string[];
  loadedRouteTrainModel: string | null;
  loadedRouteTrainName: string | null;
  loadedRouteDate: string | null;
}

export const extractTrainModelNumber = (
  trainName: string | null | undefined
): string | null => {
  if (!trainName) return null;
  const match = trainName.match(/\((\d+)\)/);
  return match ? match[1] : null;
};

/**
 * Returns true only when `routeList` has at least 2 stops AND was explicitly
 * loaded for the currently selected train (model + name) and journey date.
 * Prevents searching tickets for a newly picked train or date using a stale
 * stop list from an earlier train.
 */
export const isLoadedRouteMatchingSelection = (
  state: LoadedRouteSelectionState
): boolean =>
  Boolean(
    state.userTrainModel &&
      state.userTrainName &&
      state.journeyDate &&
      state.routeList.length >= 2 &&
      state.loadedRouteTrainModel === state.userTrainModel &&
      state.loadedRouteTrainName === state.userTrainName &&
      state.loadedRouteDate === state.journeyDate
  );
