import 'package:flutter_test/flutter_test.dart';
import 'package:spektrolab_app/app.dart';

void main() {
  testWidgets('главный экран показывает проект и измерения', (tester) async {
    await tester.pumpWidget(const SpektroLabApp());
    expect(find.text('СпектроЛаб'), findsWidgets);
    await tester.pumpAndSettle();
    expect(find.text('Недавние измерения'), findsOneWidget);
  });
}
