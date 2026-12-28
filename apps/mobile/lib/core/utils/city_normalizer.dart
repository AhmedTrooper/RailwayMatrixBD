/// Normalizes station/city names so spaces, underscores, and casing match reliably.
String normalizeCity(String city) {
  return city.trim().toLowerCase().replaceAll(RegExp(r'[\s_]+'), ' ');
}

/// Human-readable station label with underscores replaced by spaces.
String displayCityName(String city) => city.replaceAll('_', ' ');

/// Space- and underscore-tolerant substring matcher for station/train pickers.
bool matchesSearchQuery(String candidate, String query) {
  final needle = normalizeCity(query);
  if (needle.isEmpty) return true;
  return normalizeCity(candidate).contains(needle);
}

/// Extracts numeric train model inside parentheses, e.g. `PADMA EXPRESS (760)` -> `760`.
String? extractTrainModelNumber(String? trainName) {
  if (trainName == null || trainName.isEmpty) return null;
  final match = RegExp(r'\((\d+)\)').firstMatch(trainName);
  return match?.group(1);
}
