import 'dart:convert';
import 'dart:io';
import 'package:http/http.dart' as http;

class ApiService {
  static final ApiService _instance = ApiService._internal();
  factory ApiService() => _instance;
  ApiService._internal();

  // Primary URL is Fastify backend port 5001
  // On Android emulator, localhost is 10.0.2.2. On Windows / Web it is localhost.
  String get baseUrl {
    if (Platform.isAndroid) {
      return 'http://10.0.2.2:5001/api';
    }
    return 'http://localhost:5001/api';
  }

  String? _authToken;
  String? get authToken => _authToken;

  void setToken(String? token) {
    _authToken = token;
  }

  Map<String, String> _headers() {
    final h = <String, String>{
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    };
    if (_authToken != null) {
      h['Authorization'] = 'Bearer $_authToken';
    }
    return h;
  }

  /// Check server health
  Future<bool> checkHealth() async {
    try {
      final res = await http
          .get(Uri.parse('$baseUrl/health'))
          .timeout(const Duration(seconds: 2));
      return res.statusCode == 200;
    } catch (_) {
      return false;
    }
  }

  /// Real Login to Fastify Backend
  Future<Map<String, dynamic>?> login({
    required String identifier,
    required String password,
  }) async {
    try {
      final res = await http
          .post(
            Uri.parse('$baseUrl/auth/login'),
            headers: {'Content-Type': 'application/json'},
            body: jsonEncode({
              'identifier': identifier.trim(),
              'password': password.trim(),
            }),
          )
          .timeout(const Duration(seconds: 4));

      if (res.statusCode == 200) {
        final data = jsonDecode(res.body) as Map<String, dynamic>;
        if (data.containsKey('token')) {
          setToken(data['token'] as String?);
          return data;
        }
      }
      return null;
    } catch (_) {
      // Return null on network error to allow offline fallback
      return null;
    }
  }

  /// Register customer via API
  Future<Map<String, dynamic>?> createCustomer(Map<String, dynamic> payload) async {
    try {
      final res = await http
          .post(
            Uri.parse('$baseUrl/customers'),
            headers: _headers(),
            body: jsonEncode(payload),
          )
          .timeout(const Duration(seconds: 4));

      if (res.statusCode == 201 || res.statusCode == 200) {
        return jsonDecode(res.body) as Map<String, dynamic>;
      }
      return null;
    } catch (_) {
      return null;
    }
  }

  /// Apply for loan via API
  Future<Map<String, dynamic>?> applyLoan(Map<String, dynamic> payload) async {
    try {
      final res = await http
          .post(
            Uri.parse('$baseUrl/loans/applications'),
            headers: _headers(),
            body: jsonEncode(payload),
          )
          .timeout(const Duration(seconds: 4));

      if (res.statusCode == 201 || res.statusCode == 200) {
        return jsonDecode(res.body) as Map<String, dynamic>;
      }
      return null;
    } catch (_) {
      return null;
    }
  }

  /// Collect EMI via API
  Future<Map<String, dynamic>?> collectEMI(Map<String, dynamic> payload) async {
    try {
      final res = await http
          .post(
            Uri.parse('$baseUrl/collections/collect'),
            headers: _headers(),
            body: jsonEncode(payload),
          )
          .timeout(const Duration(seconds: 4));

      if (res.statusCode == 201 || res.statusCode == 200) {
        return jsonDecode(res.body) as Map<String, dynamic>;
      }
      return null;
    } catch (_) {
      return null;
    }
  }

  Future<List<Map<String, dynamic>>> fetchLocation(String path) async {
    try {
      final res = await http
          .get(Uri.parse('$baseUrl/locations/$path'), headers: _headers())
          .timeout(const Duration(seconds: 6));
      if (res.statusCode == 200) {
        final body = jsonDecode(res.body);
        final rows = body is List ? body : (body is Map ? body['items'] : null);
        if (rows is List) {
          return rows.whereType<Map>().map((row) => Map<String, dynamic>.from(row)).toList();
        }
      }
      return [];
    } catch (_) {
      return [];
    }
  }

  /// Fetch Customers from Real MongoDB API
  Future<List<dynamic>> fetchCustomers() async {
    try {
      final res = await http
          .get(Uri.parse('$baseUrl/customers'), headers: _headers())
          .timeout(const Duration(seconds: 4));

      if (res.statusCode == 200) {
        return jsonDecode(res.body) as List<dynamic>;
      }
      return [];
    } catch (_) {
      return [];
    }
  }

  /// Fetch Centres from Real MongoDB API
  Future<List<dynamic>> fetchCentres() async {
    try {
      final res = await http
          .get(Uri.parse('$baseUrl/centres'), headers: _headers())
          .timeout(const Duration(seconds: 4));

      if (res.statusCode == 200) {
        return jsonDecode(res.body) as List<dynamic>;
      }
      return [];
    } catch (_) {
      return [];
    }
  }

  /// Fetch Groups from Real MongoDB API
  Future<List<dynamic>> fetchGroups() async {
    try {
      final res = await http
          .get(Uri.parse('$baseUrl/groups'), headers: _headers())
          .timeout(const Duration(seconds: 4));

      if (res.statusCode == 200) {
        return jsonDecode(res.body) as List<dynamic>;
      }
      return [];
    } catch (_) {
      return [];
    }
  }

  /// Fetch Active Loans from Real MongoDB API
  Future<List<dynamic>> fetchActiveLoans() async {
    try {
      final res = await http
          .get(Uri.parse('$baseUrl/loans/active'), headers: _headers())
          .timeout(const Duration(seconds: 4));

      if (res.statusCode == 200) {
        return jsonDecode(res.body) as List<dynamic>;
      }
      return [];
    } catch (_) {
      return [];
    }
  }

  /// Fetch FO Stats from Real MongoDB API
  Future<Map<String, dynamic>?> fetchStats(String foId) async {
    try {
      final res = await http
          .get(Uri.parse('$baseUrl/stats/field-officer/$foId'), headers: _headers())
          .timeout(const Duration(seconds: 4));

      if (res.statusCode == 200) {
        return jsonDecode(res.body) as Map<String, dynamic>;
      }
      return null;
    } catch (_) {
      return null;
    }
  }

  /// Submit cash handover via API
  Future<Map<String, dynamic>?> submitCashHandover(Map<String, dynamic> payload) async {
    try {
      final res = await http
          .post(
            Uri.parse('$baseUrl/finance/cash-tracking'),
            headers: _headers(),
            body: jsonEncode(payload),
          )
          .timeout(const Duration(seconds: 4));

      if (res.statusCode == 201 || res.statusCode == 200) {
        return jsonDecode(res.body) as Map<String, dynamic>;
      }
      return null;
    } catch (_) {
      return null;
    }
  }

  /// Fetch Receipts from Real MongoDB API
  Future<List<dynamic>> fetchReceipts() async {
    try {
      final res = await http
          .get(Uri.parse('$baseUrl/receipts'), headers: _headers())
          .timeout(const Duration(seconds: 4));

      if (res.statusCode == 200) {
        return jsonDecode(res.body) as List<dynamic>;
      }
      return [];
    } catch (_) {
      return [];
    }
  }

  /// Fetch Collections from Real MongoDB API
  Future<List<dynamic>> fetchCollections() async {
    try {
      final res = await http
          .get(Uri.parse('$baseUrl/collections'), headers: _headers())
          .timeout(const Duration(seconds: 4));

      if (res.statusCode == 200) {
        return jsonDecode(res.body) as List<dynamic>;
      }
      return [];
    } catch (_) {
      return [];
    }
  }
}

