abstract final class ApiConstants {
  static const String baseUrl = 'https://railspaapi.shohoz.com';
  static const String searchTripsPath = '/v1.0/web/bookings/search-trips-v2';
  static const String trainRoutesPath = '/v1.0/web/train-routes';

  static const String githubUrl = 'https://github.com/AhmedTrooper';
  static const String tutorialUrl = 'https://www.youtube.com/@AhmedTrooper';
  static const String appVersion = '1.0.0';

  static Uri buildEticketSearchUri({
    required String fromCity,
    required String toCity,
    required String railwayDate,
    required String seatClass,
  }) {
    return Uri.https('eticket.railway.gov.bd', '/booking/train/search', {
      'fromcity': fromCity,
      'tocity': toCity,
      'doj': railwayDate,
      'class': seatClass,
    });
  }
}
