import 'package:flutter_test/flutter_test.dart';
import 'package:field_officer_app/main.dart';

void main() {
  testWidgets('EtyonFieldOfficerApp smoke test', (WidgetTester tester) async {
    await tester.pumpWidget(const EtyonFieldOfficerApp());
    expect(find.byType(EtyonFieldOfficerApp), findsOneWidget);
  });
}
