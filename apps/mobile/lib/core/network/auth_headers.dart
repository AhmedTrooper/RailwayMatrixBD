String stripQuotesAndTrim(String value) {
  var cleaned = value.trim();
  if ((cleaned.startsWith('"') && cleaned.endsWith('"')) ||
      (cleaned.startsWith("'") && cleaned.endsWith("'"))) {
    cleaned = cleaned.substring(1, cleaned.length - 1).trim();
  }
  return cleaned;
}

String normalizeAuthToken(String token) {
  var value = stripQuotesAndTrim(token);
  if (value.toLowerCase().startsWith('bearer ')) {
    value = value.substring(7).trim();
  }
  return value;
}

Map<String, String> railwayAuthHeaders({
  required String? token,
  required String? ssdk,
  required String? uudid,
}) {
  return {
    'Accept': 'application/json',
    'Authorization': 'Bearer ${normalizeAuthToken(token ?? '')}',
    'x-device-id': stripQuotesAndTrim(uudid ?? ''),
    'x-device-key': stripQuotesAndTrim(ssdk ?? ''),
  };
}
