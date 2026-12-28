/// Strict route-ownership check preventing stale stop lists from being searched
/// after a train or journey date change.
bool isLoadedRouteMatchingSelection({
  required String? userTrainModel,
  required String? userTrainName,
  required String? journeyDate,
  required List<String> routeList,
  required String? loadedRouteTrainModel,
  required String? loadedRouteTrainName,
  required String? loadedRouteDate,
}) {
  return userTrainModel != null &&
      userTrainModel.isNotEmpty &&
      userTrainName != null &&
      userTrainName.isNotEmpty &&
      journeyDate != null &&
      journeyDate.isNotEmpty &&
      routeList.length >= 2 &&
      loadedRouteTrainModel == userTrainModel &&
      loadedRouteTrainName == userTrainName &&
      loadedRouteDate == journeyDate;
}
