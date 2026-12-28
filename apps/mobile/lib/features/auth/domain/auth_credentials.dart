import 'package:flutter/foundation.dart';

@immutable
class AuthCredentials {
  const AuthCredentials({this.token, this.ssdk, this.uudid = ''});

  final String? token;
  final String? ssdk;
  final String uudid;

  bool get hasToken => token != null && token!.isNotEmpty;
  bool get hasSsdk => ssdk != null && ssdk!.isNotEmpty;
  bool get hasUudid => uudid.isNotEmpty;
  bool get isComplete => hasToken && hasSsdk && hasUudid;

  AuthCredentials copyWith({
    String? Function()? token,
    String? Function()? ssdk,
    String? uudid,
  }) {
    return AuthCredentials(
      token: token != null ? token() : this.token,
      ssdk: ssdk != null ? ssdk() : this.ssdk,
      uudid: uudid ?? this.uudid,
    );
  }

  @override
  bool operator ==(Object other) {
    return identical(this, other) ||
        other is AuthCredentials &&
            other.token == token &&
            other.ssdk == ssdk &&
            other.uudid == uudid;
  }

  @override
  int get hashCode => Object.hash(token, ssdk, uudid);
}
